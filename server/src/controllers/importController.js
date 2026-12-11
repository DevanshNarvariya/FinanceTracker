import { Readable } from 'node:stream';
import csvParser from 'csv-parser';
import Transaction from '../models/Transaction.js';
import CategoryRule from '../models/CategoryRule.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { categorizeMerchant, loadUserCategoryRules } from '../utils/categorizer.js';

function cleanNumber(val) {
  if (val === undefined || val === null) return NaN;
  const cleaned = String(val).replace(/[₹,\s]|rs\.?|inr/gi, '').trim();
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function parseFlexibleDate(val) {
  if (!val) return new Date();
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = dmy[3].length === 2 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function extractUpiRefFromText(text) {
  if (!text) return undefined;
  const explicit = text.match(
    /(?:utr|upi\s*ref(?:\s*no|\s*id)?|ref(?:\s*no)?|imps\s*ref)[:\s#/-]*([A-Za-z0-9]{8,24})/i
  );
  if (explicit) return explicit[1].trim();

  const upiSlash = text.match(/upi\/(?:dr|cr)\/(\d{10,16})/i);
  if (upiSlash) return upiSlash[1].trim();

  return undefined;
}

function extractMerchantFromNarration(narration) {
  if (!narration) return '';
  const upiSlash = narration.match(/upi\/(?:dr|cr)\/\d+\/([^/]+)/i);
  if (upiSlash) return upiSlash[1].trim();

  const vpa = narration.match(/([a-zA-Z0-9._-]+@[a-zA-Z]+)/);
  if (vpa) return vpa[1].trim();

  return narration.trim().slice(0, 80);
}

function parseCsvBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const rows = [];
    Readable.from(buffer)
      .pipe(
        csvParser({
          mapHeaders: ({ header }) =>
            header.trim().toLowerCase().replace(/[^a-z0-9]+/g, ''),
        })
      )
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', (err) => reject(err));
  });
}

function extractStatementRow(row) {
  const rawDate =
    row.date || row.txndate || row.transactiondate || row.valuedate || row.posteddate;
  const rawTitle =
    row.title ||
    row.description ||
    row.narration ||
    row.particulars ||
    row.details ||
    row.remarks ||
    '';
  const rawMerchant =
    row.merchant || row.payee || row.vpa || row.upiid || row.counterparty || '';
  const rawRef =
    row.upirefid ||
    row.utr ||
    row.refno ||
    row.reference ||
    row.referenceid ||
    row.chqrefno ||
    row.transactionid ||
    '';

  const debitVal = cleanNumber(
    row.debit ?? row.withdrawal ?? row.withdrawalamt ?? row.dramount
  );
  const creditVal = cleanNumber(
    row.credit ?? row.deposit ?? row.depositamt ?? row.cramount
  );
  const singleAmount = cleanNumber(row.amount);

  let amount = NaN;
  let type = 'expense';

  if (Number.isFinite(debitVal) && debitVal > 0) {
    amount = debitVal;
    type = 'expense';
  } else if (Number.isFinite(creditVal) && creditVal > 0) {
    amount = creditVal;
    type = 'income';
  } else if (Number.isFinite(singleAmount) && singleAmount !== 0) {
    amount = Math.abs(singleAmount);
    const rawType = String(row.type || row.drcr || '').trim().toLowerCase();
    if (singleAmount < 0 || ['dr', 'debit', 'expense'].includes(rawType)) {
      type = 'expense';
    } else if (['cr', 'credit', 'income'].includes(rawType)) {
      type = 'income';
    }
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const narration = String(rawTitle).trim();
  const merchant = String(rawMerchant).trim() || extractMerchantFromNarration(narration);
  const title = narration || merchant || 'Bank / UPI Transaction';
  const upiRefId =
    String(rawRef).trim() || extractUpiRefFromText(narration) || undefined;

  return {
    title: title.slice(0, 120),
    amount: Number(amount.toFixed(2)),
    type,
    date: parseFlexibleDate(rawDate),
    merchant: merchant.slice(0, 120),
    upiRefId,
    notes: narration.slice(0, 500),
  };
}

export function parseBankSms(smsText) {
  const text = String(smsText || '').trim();
  if (!text) {
    throw new AppError('smsText is required', 400);
  }

  const amountMatch = text.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!amountMatch) {
    throw new AppError('Could not extract transaction amount from SMS text', 400);
  }
  const amount = cleanNumber(amountMatch[1]);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError('Extracted amount must be greater than 0', 400);
  }

  const isCredit = /\b(credited|received|deposited|refund|cr)\b/i.test(text);
  const isDebit = /\b(debited|spent|paid|sent|withdrawn|deducted|purchase|dr)\b/i.test(text);
  const type = isCredit && !isDebit ? 'income' : 'expense';

  const upiRefId = extractUpiRefFromText(text);

  let merchant = '';
  const merchantPhrase = text.match(
    /(?:at|to|towards|from|info[:\s]+|vpa\s+)([A-Za-z0-9 &._@-]{2,60}?)(?=\s+(?:on|via|ref|utr|upi|avl|bal|if\b)|[.;,]|$)/i
  );
  if (merchantPhrase) {
    merchant = merchantPhrase[1].trim();
  } else {
    const vpaMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z]+)/);
    if (vpaMatch) {
      merchant = vpaMatch[1].trim();
    }
  }

  const dateMatch = text.match(
    /\b(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}-[A-Za-z]{3}-\d{2,4})\b/
  );
  const date = dateMatch ? parseFlexibleDate(dateMatch[1]) : new Date();

  const title = merchant
    ? `${type === 'income' ? 'From' : 'Paid to'} ${merchant}`.slice(0, 120)
    : type === 'income'
      ? 'SMS Credit Alert'
      : 'SMS Debit Alert';

  return {
    title,
    amount: Number(amount.toFixed(2)),
    type,
    date,
    merchant: merchant.slice(0, 120),
    upiRefId,
    notes: text.slice(0, 500),
  };
}

export const importStatement = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('CSV statement file is required (field: file)', 400);
  }

  const rawRows = await parseCsvBuffer(req.file.buffer);
  if (rawRows.length === 0) {
    throw new AppError('Uploaded CSV statement contains no rows', 400);
  }

  const parsedRows = [];
  let skippedInvalidCount = 0;

  for (const row of rawRows) {
    const extracted = extractStatementRow(row);
    if (!extracted) {
      skippedInvalidCount += 1;
    } else {
      parsedRows.push(extracted);
    }
  }

  const candidateRefIds = parsedRows
    .map((r) => r.upiRefId)
    .filter(Boolean);

  const existingRefs = candidateRefIds.length
    ? await Transaction.find({ upiRefId: { $in: candidateRefIds } })
        .select('upiRefId')
        .lean()
    : [];

  const seenRefIds = new Set(existingRefs.map((doc) => doc.upiRefId));
  const customRules = await loadUserCategoryRules(req.userId);

  const docsToInsert = [];
  let skippedDuplicatesCount = 0;
  let needsReviewCount = 0;

  for (const row of parsedRows) {
    if (row.upiRefId) {
      if (seenRefIds.has(row.upiRefId)) {
        skippedDuplicatesCount += 1;
        continue;
      }
      seenRefIds.add(row.upiRefId);
    }

    const catResult = await categorizeMerchant({
      merchant: row.merchant,
      title: row.title,
      notes: row.notes,
      userId: req.userId,
      customRules,
    });

    if (catResult.needsReview) needsReviewCount += 1;

    docsToInsert.push({
      userId: req.userId,
      title: row.title,
      amount: row.amount,
      type: row.type,
      category: catResult.category,
      date: row.date,
      notes: row.notes,
      merchant: row.merchant,
      ...(row.upiRefId ? { upiRefId: row.upiRefId } : {}),
      source: 'statement',
      needsReview: catResult.needsReview,
    });
  }

  let insertedDocs = [];
  if (docsToInsert.length > 0) {
    insertedDocs = await Transaction.insertMany(docsToInsert, { ordered: true });
  }

  res.status(insertedDocs.length > 0 ? 201 : 200).json({
    data: {
      totalRows: rawRows.length,
      insertedCount: insertedDocs.length,
      skippedDuplicatesCount,
      skippedInvalidCount,
      needsReviewCount,
      transactions: insertedDocs,
    },
  });
});

export const importSms = asyncHandler(async (req, res) => {
  const smsText = req.body?.smsText ?? req.body?.text ?? req.body?.message;
  const parsed = parseBankSms(smsText);

  if (parsed.upiRefId) {
    const existing = await Transaction.findOne({ upiRefId: parsed.upiRefId }).lean();
    if (existing) {
      throw new AppError(
        `Duplicate transaction: upiRefId ${parsed.upiRefId} already exists`,
        409
      );
    }
  }

  const catResult = await categorizeMerchant({
    merchant: parsed.merchant,
    title: parsed.title,
    notes: parsed.notes,
    userId: req.userId,
  });

  const transaction = await Transaction.create({
    userId: req.userId,
    title: parsed.title,
    amount: parsed.amount,
    type: parsed.type,
    category: catResult.category,
    date: parsed.date,
    notes: parsed.notes,
    merchant: parsed.merchant,
    ...(parsed.upiRefId ? { upiRefId: parsed.upiRefId } : {}),
    source: 'sms',
    needsReview: catResult.needsReview,
  });

  res.status(201).json({ data: transaction });
});

export const getCategoryRules = asyncHandler(async (req, res) => {
  const rules = await CategoryRule.find({ userId: req.userId })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ count: rules.length, data: rules });
});

export const deleteCategoryRule = asyncHandler(async (req, res) => {
  const rule = await CategoryRule.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId,
  });
  if (!rule) {
    throw new AppError('Category rule not found', 404);
  }
  res.json({ message: 'Category rule deleted', data: { id: rule._id } });
});
