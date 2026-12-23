export interface MaskResult {
  maskedText: string;
  counts: {
    emails: number;
    phones: number;
    cards: number;
  };
  total: number;
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const CARD_RE = /\b(?:\d[ -]*?){13,16}\b/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)\d{3,5}[\s-]?\d{4,5}\b/g;

export function maskSensitiveText(input: string): MaskResult {
  let emails = 0;
  let cards = 0;
  let phones = 0;

  let maskedText = input.replace(EMAIL_RE, () => {
    emails += 1;
    return "[EMAIL]";
  });

  maskedText = maskedText.replace(CARD_RE, () => {
    cards += 1;
    return "[CARD]";
  });

  maskedText = maskedText.replace(PHONE_RE, (match) => {
    // Avoid masking plain years or tiny numbers
    const digits = match.replace(/\D/g, "");
    if (digits.length < 10) return match;
    phones += 1;
    return "[PHONE]";
  });

  return {
    maskedText,
    counts: { emails, phones, cards },
    total: emails + phones + cards,
  };
}