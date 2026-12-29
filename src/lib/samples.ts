export interface SampleDataset {
  id: string;
  label: string;
  description: string;
  fileName: string;
  rows: Record<string, unknown>[];
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: "daraz",
    label: "Daraz / E-Commerce Orders",
    description: "Includes duplicates, null values, messy currencies, and mixed dates",
    fileName: "daraz_orders_export.csv",
    rows: [
      { Order_ID: "DZ-1001", Product_Name: "Wireless Earbuds Pro", Category: "Electronics", Qty: 2, Paid_Price: "₹ 5,400", Cost: "3,400", Customer: "  aarav  sharma ", City: "Kathmandu", Order_Date: "12/09/2026" },
      { Order_ID: "DZ-1001", Product_Name: "Wireless Earbuds Pro", Category: "Electronics", Qty: 2, Paid_Price: "₹ 5,400", Cost: "3,400", Customer: "  aarav  sharma ", City: "Kathmandu", Order_Date: "12/09/2026" },
      { Order_ID: "DZ-1002", Product_Name: "Smart Fitness Watch", Category: "Electronics", Qty: 1, Paid_Price: "₹ 6,500", Cost: "4,100", Customer: "Priya Nair", City: "Pokhara", Order_Date: "2026-10-04" },
      { Order_ID: "DZ-1003", Product_Name: "Running Shoes X1", Category: "Footwear", Qty: 3, Paid_Price: "₹ 13,500", Cost: "8,700", Customer: "Rohan Verma", City: "Kathmandu", Order_Date: "18/10/2026" },
      { Order_ID: "DZ-1004", Product_Name: "Organic Green Tea", Category: "Grocery", Qty: 5, Paid_Price: "₹ 2,500", Cost: "1,300", Customer: "N/A", City: "Lalitpur", Order_Date: "2026-11-02" },
      { Order_ID: "DZ-1005", Product_Name: "Smart Fitness Watch", Category: "Electronics", Qty: 2, Paid_Price: "₹ 13,000", Cost: "8,200", Customer: "Kabir Mehta", City: "Kathmandu", Order_Date: "15/11/2026" },
      { Order_ID: "DZ-1006", Product_Name: "Cotton Casual Shirt", Category: "Apparel", Qty: 4, Paid_Price: "₹ 6,000", Cost: "3,200", Customer: "Sita Rai", City: "Biratnagar", Order_Date: "2026-11-24" },
      { Order_ID: "DZ-1007", Product_Name: "Wireless Earbuds Pro", Category: "Electronics", Qty: 3, Paid_Price: "₹ 8,100", Cost: "5,100", Customer: "Simran Kaur", City: "Kathmandu", Order_Date: "08/12/2026" },
      { Order_ID: "DZ-1008", Product_Name: "Gaming Mechanical Keyboard", Category: "Electronics", Qty: 2, Paid_Price: "₹ 11,200", Cost: "7,000", Customer: "Hari Thapa", City: "Pokhara", Order_Date: "2026-12-19" },
    ],
  },
  {
    id: "retail",
    label: "Retail Store Sales & Profit",
    description: "Monthly store revenue, cost, profit, and branch breakdown",
    fileName: "retail_store_2026.xlsx",
    rows: [
      { Branch: "Main Store", Department: "Appliances", Item: "Air Fryer 4L", Units_Sold: 14, Revenue: 98000, Profit: 29400, Sale_Date: "2026-08-15" },
      { Branch: "City Mall", Department: "Appliances", Item: "Espresso Maker", Units_Sold: 8, Revenue: 72000, Profit: 23000, Sale_Date: "2026-09-10" },
      { Branch: "Main Store", Department: "Audio", Item: "Bluetooth Speaker", Units_Sold: 22, Revenue: 66000, Profit: 24200, Sale_Date: "2026-09-22" },
      { Branch: "Airport Kiosk", Department: "Accessories", Item: "Power Bank 20K", Units_Sold: 35, Revenue: 52500, Profit: 21000, Sale_Date: "2026-10-12" },
      { Branch: "City Mall", Department: "Appliances", Item: "Air Fryer 4L", Units_Sold: 18, Revenue: 126000, Profit: 37800, Sale_Date: "2026-11-05" },
      { Branch: "Main Store", Department: "Audio", Item: "Noise Cancel Headphones", Units_Sold: 15, Revenue: 135000, Profit: 47250, Sale_Date: "2026-12-14" },
    ],
  },
];
