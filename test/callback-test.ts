export function processItems(items: any[]): any[] {
  const result = items.map(item => {
    if (item.active) {
      return { ...item, processed: true };
    } else {
      return { ...item, processed: false };
    }
  });

  return result;
}

export function calculateSum(numbers: number[]): number {
  return numbers.reduce((acc, num) => {
    if (num > 0) {
      return acc + num;
    }
    return acc;
  }, 0);
}

export function filterAndTransform(items: any[]): any[] {
  return items
    .filter(item => {
      if (item && item.valid) {
        return true;
      }
      return false;
    })
    .map(item => {
      return item.value ? item.value * 2 : 0;
    });
}
