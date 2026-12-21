export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "returned", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: "Нова",
  confirmed: "Потвърдена",
  shipped: "Изпратена",
  delivered: "Доставена",
  returned: "Върната",
  cancelled: "Отказана",
};

export const DELIVERY_LABEL = {
  office: "До офис на Еконт",
  apm: "До Еконтомат",
  address: "До адрес с Еконт",
} as const;

/** sessionStorage key for the thank-you page: the summary never travels in the URL. */
export const LAST_ORDER_KEY = "seraphe.lastOrder";
