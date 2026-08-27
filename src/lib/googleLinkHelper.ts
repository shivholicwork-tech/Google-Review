/**
 * Utility to parse, sanitize, format, and auto-fix Google Review URLs and IDs.
 * 
 * Prevents Google 404 errors caused by:
 * 1. Numeric CIDs passed as `placeid=` (e.g. placeid=10314025878877269257 -> 404 error)
 * 2. Missing protocols (e.g. g.page/r/... -> https://g.page/r/...)
 * 3. Short Google Maps share links (maps.app.goo.gl)
 * 4. Google Place IDs (ChIJ...)
 * 5. Google Business Search Fallbacks
 */

export interface GoogleUrlAnalysis {
  cleanedUrl: string;
  originalInput: string;
  detectedType: 'place_id' | 'cid_numeric' | 'shortlink' | 'maps_share' | 'maps_place' | 'maps_search' | 'custom' | 'empty';
  isValid: boolean;
  typeLabel: string;
  statusMessage: string;
  isAutoFixed: boolean;
}

export function cleanAndNormalizeGoogleReviewUrl(
  input: string | undefined | null,
  businessName?: string,
  address?: string
): GoogleUrlAnalysis {
  const raw = (input || '').trim();

  if (!raw) {
    // If no URL is configured, build a Google Maps search fallback using business name and address
    if (businessName) {
      const query = [businessName, address].filter(Boolean).join(' ');
      const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
      return {
        cleanedUrl: searchUrl,
        originalInput: '',
        detectedType: 'maps_search',
        isValid: true,
        typeLabel: 'Google Maps Search Link',
        statusMessage: 'Auto-generated search link based on business name.',
        isAutoFixed: true,
      };
    }
    return {
      cleanedUrl: '',
      originalInput: '',
      detectedType: 'empty',
      isValid: false,
      typeLabel: 'Empty URL',
      statusMessage: 'Please enter a Google Review link or Place ID.',
      isAutoFixed: false,
    };
  }

  let formatted = raw;

  // 1. Check if the user just entered a numeric CID (e.g., 10314025878877269257 or 18-20 digits)
  if (/^\d{10,25}$/.test(formatted)) {
    return {
      cleanedUrl: `https://search.google.com/local/writereview?ludocid=${formatted}`,
      originalInput: raw,
      detectedType: 'cid_numeric',
      isValid: true,
      typeLabel: 'Google Business CID (Numeric)',
      statusMessage: 'Converted numeric CID to official Google Review link (?ludocid=).',
      isAutoFixed: true,
    };
  }

  // 2. Check if the user entered a Google Place ID directly (starts with ChIJ or standard alphanumeric)
  if (/^ChIJ[A-Za-z0-9_-]{20,}$/.test(formatted) || /^[A-Za-z0-9_-]{27,}$/.test(formatted)) {
    return {
      cleanedUrl: `https://search.google.com/local/writereview?placeid=${formatted}`,
      originalInput: raw,
      detectedType: 'place_id',
      isValid: true,
      typeLabel: 'Google Place ID',
      statusMessage: 'Converted Place ID to direct Google Review writing form.',
      isAutoFixed: true,
    };
  }

  // Ensure protocol
  if (!formatted.startsWith('http://') && !formatted.startsWith('https://')) {
    formatted = `https://${formatted}`;
  }

  // 3. Fix the critical Google 404 bug: `placeid=` with purely numeric digits!
  // e.g. search.google.com/local/writereview?placeid=10314025878877269257
  // Google returns 404 for placeid=<numbers>. The correct parameter for numbers is `ludocid=` or `maps.google.com/?cid=`!
  const numericPlaceIdMatch = formatted.match(/[?&]placeid=(\d{10,25})(?:&|$)/i);
  if (numericPlaceIdMatch) {
    const numericCid = numericPlaceIdMatch[1];
    const fixedUrl = `https://search.google.com/local/writereview?ludocid=${numericCid}`;
    return {
      cleanedUrl: fixedUrl,
      originalInput: raw,
      detectedType: 'cid_numeric',
      isValid: true,
      typeLabel: 'Fixed Google CID (Was 404 placeid)',
      statusMessage: 'Fixed invalid numeric placeid to official ?ludocid parameter to prevent Google 404 error.',
      isAutoFixed: true,
    };
  }

  // 4. Check for Google Shortlinks (g.page/r/... or g.page/...)
  if (formatted.includes('g.page')) {
    let cleanShortlink = formatted;
    // If it's g.page/r/XXXXX but missing /review, append /review
    if (/g\.page\/r\/[^/?#]+$/i.test(cleanShortlink)) {
      cleanShortlink = `${cleanShortlink}/review`;
    }
    return {
      cleanedUrl: cleanShortlink,
      originalInput: raw,
      detectedType: 'shortlink',
      isValid: true,
      typeLabel: 'Google Business Shortlink',
      statusMessage: 'Direct official Google Business shortlink.',
      isAutoFixed: cleanShortlink !== raw,
    };
  }

  // 5. Check for Google Maps app share links (maps.app.goo.gl/...)
  if (formatted.includes('maps.app.goo.gl') || formatted.includes('goo.gl/maps')) {
    return {
      cleanedUrl: formatted,
      originalInput: raw,
      detectedType: 'maps_share',
      isValid: true,
      typeLabel: 'Google Maps Share Link',
      statusMessage: 'Official Google Maps mobile link.',
      isAutoFixed: formatted !== raw,
    };
  }

  // 6. Check for standard writereview link with valid alphanumeric placeid
  if (formatted.includes('search.google.com/local/writereview')) {
    return {
      cleanedUrl: formatted,
      originalInput: raw,
      detectedType: 'place_id',
      isValid: true,
      typeLabel: 'Google Write Review Portal',
      statusMessage: 'Direct link to Google write-review modal.',
      isAutoFixed: formatted !== raw,
    };
  }

  // 7. Check for maps.google.com/?cid= or google.com/maps?cid=
  if (formatted.includes('cid=')) {
    return {
      cleanedUrl: formatted,
      originalInput: raw,
      detectedType: 'cid_numeric',
      isValid: true,
      typeLabel: 'Google Maps CID Link',
      statusMessage: 'Google Maps listing link with CID.',
      isAutoFixed: formatted !== raw,
    };
  }

  // 8. General Google Maps place link
  if (formatted.includes('google.com/maps/place/')) {
    return {
      cleanedUrl: formatted,
      originalInput: raw,
      detectedType: 'maps_place',
      isValid: true,
      typeLabel: 'Google Maps Place Link',
      statusMessage: 'Google Maps place directory link.',
      isAutoFixed: formatted !== raw,
    };
  }

  // 9. Standard Custom Link
  const isLikelyUrl = /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(formatted);
  return {
    cleanedUrl: formatted,
    originalInput: raw,
    detectedType: 'custom',
    isValid: isLikelyUrl,
    typeLabel: isLikelyUrl ? 'Custom Web URL' : 'Unrecognized Format',
    statusMessage: isLikelyUrl
      ? 'Custom URL configured.'
      : 'Please ensure this is a valid URL starting with https://.',
    isAutoFixed: formatted !== raw,
  };
}

/**
 * Creates an optimal write-review link given either a Place ID (ChIJ...) or a numeric CID.
 */
export function buildOptimalGoogleReviewUrl(idOrUrl: string, businessName?: string, address?: string): string {
  const analysis = cleanAndNormalizeGoogleReviewUrl(idOrUrl, businessName, address);
  return analysis.cleanedUrl;
}
