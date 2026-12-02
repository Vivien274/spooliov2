export interface StripeLineItem {
  id: string;
  description: string;
  quantity: number;
  amount_subtotal?: number;
  amount_total: number;
}

/**
 * Fetches all line items for a Stripe Checkout Session, paginating with limit=100
 * so orders with more than 10 items are never truncated by Stripe's default limit=10.
 */
export async function fetchAllStripeLineItems(
  sessionId: string,
  stripeKey: string
): Promise<StripeLineItem[]> {
  const allItems: StripeLineItem[] = [];
  let startingAfter: string | null = null;

  for (let page = 0; page < 20; page++) {
    const url = new URL(`https://api.stripe.com/v1/checkout/sessions/${sessionId}/line_items`);
    url.searchParams.set("limit", "100");
    if (startingAfter) {
      url.searchParams.set("starting_after", startingAfter);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${stripeKey}` },
    });

    if (!res.ok) {
      if (page === 0) {
        throw new Error(`Stripe line_items HTTP ${res.status}`);
      }
      break;
    }

    const data = await res.json();
    const batch: StripeLineItem[] = Array.isArray(data?.data) ? data.data : [];
    allItems.push(...batch);

    if (!data?.has_more || batch.length === 0) {
      break;
    }
    startingAfter = batch[batch.length - 1].id;
  }

  return allItems;
}
