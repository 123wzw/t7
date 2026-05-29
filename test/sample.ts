export function processUserData(user: any): string {
  let result = '';

  if (user) {
    if (user.profile) {
      if (user.profile.address) {
        if (user.profile.address.city) {
          result = user.profile.address.city;
        } else {
          result = 'Unknown City';
        }
      }
    }
  }

  return result;
}

export function calculateScore(level: number, hasBonus: boolean, isPremium: boolean): number {
  let score = 0;

  if (level > 10 && hasBonus || isPremium) {
    score += 100;
  } else if (level > 5) {
    score += 50;
  } else {
    score += 10;
  }

  return score > 0 ? score : 1;
}

export function handleAction(action: string): string {
  try {
    switch (action) {
      case 'create':
        return 'Creating...';
      case 'update':
        return 'Updating...';
      case 'delete':
        return 'Deleting...';
      case 'read':
        return 'Reading...';
      default:
        return 'Unknown action';
    }
  } catch (e) {
    return 'Error occurred';
  }
}

export function getUserName(user: any): string {
  return user?.profile?.name ?? 'Guest';
}

export function getFirstItem(items: any[]): any {
  return items?.[0]?.value;
}

export function executeCommand(cmd: any): void {
  cmd?.execute?.();
}

export class OrderProcessor {
  processOrder(order: any): boolean {
    let processed = false;

    for (let i = 0; i < order.items.length; i++) {
      const item = order.items[i];
      
      for (const key in item) {
        if (item.hasOwnProperty(key)) {
          for (const tag of item.tags) {
            if (tag === 'special') {
              processed = true;
            }
          }
        }
      }
    }

    return processed;
  }

  validateOrder(order: any): boolean {
    if (!order) return false;
    if (!order.id) return false;
    if (!order.items || order.items.length === 0) return false;
    if (!order.customer) return false;
    if (!order.customer.email) return false;
    if (order.status !== 'pending') return false;
    if (order.total <= 0) return false;
    if (order.currency !== 'USD') return false;
    if (!order.shippingAddress) return false;
    if (!order.billingAddress) return false;

    return true;
  }
}
