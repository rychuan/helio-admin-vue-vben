import dayjs from 'dayjs';

/**
 * 金额格式化：1234567.8 -> 1,234,567.80
 */
export function formatAmount(amount: number | string | undefined | null): string {
  const num = Number(amount);
  if (isNaN(num)) {
    return '-';
  }
  return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * 百分比格式化：12.3 -> 12.3%
 */
export function formatPercent(value: number | string | undefined | null): string {
  const num = Number(value);
  if (isNaN(num)) {
    return '-';
  }
  return `${num}%`;
}

/**
 * 日期格式化
 */
export function formatDate(
  date: string | number | Date | undefined | null,
  template = 'YYYY-MM-DD',
): string {
  if (!date) {
    return '-';
  }
  return dayjs(date).format(template);
}

/**
 * 日期时间格式化
 */
export function formatDateTime(date: string | number | Date | undefined | null): string {
  return formatDate(date, 'YYYY-MM-DD HH:mm:ss');
}

/**
 * 统计表格列的数值求和(用于 BasicTable 的 summaryFunc)
 */
export function summarizeAmount(data: Recordable[], field: string): string {
  const total = (data || []).reduce((sum, item) => sum + (Number(item[field]) || 0), 0);
  return formatAmount(total);
}
