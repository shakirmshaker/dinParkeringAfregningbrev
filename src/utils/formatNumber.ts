/**
 * Formats a number using Danish/EU conventions:
 * - Comma (,) for decimal separator
 * - Dot (.) for thousands separator
 *
 * @param value - The number to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted number string
 *
 * @example
 * formatDanishNumber(1234.56) // "1.234,56"
 * formatDanishNumber(1234.567, 3) // "1.234,567"
 */
export const formatDanishNumber = (value: number, decimals: number = 2): string => {
  return value.toLocaleString('da-DK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

/**
 * Formats a currency amount in Danish format with "kr" suffix
 *
 * @param value - The amount to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted currency string
 *
 * @example
 * formatDanishCurrency(1234.56) // "1.234,56 kr"
 */
export const formatDanishCurrency = (value: number, decimals: number = 2): string => {
  return `${formatDanishNumber(value, decimals)} kr`
}

/**
 * Formats a percentage in Danish format with "%" suffix
 *
 * @param value - The percentage value to format
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted percentage string
 *
 * @example
 * formatDanishPercentage(12.5) // "12,50%"
 */
export const formatDanishPercentage = (value: number, decimals: number = 2): string => {
  return `${formatDanishNumber(value, decimals)}%`
}
