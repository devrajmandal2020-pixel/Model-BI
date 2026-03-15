import random
from datetime import datetime, timedelta

def generate_example_data():
    regions = ['East', 'West', 'North', 'South']
    categories = ['Electronics', 'Furniture', 'Clothing', 'Accessories']
    sub_categories = {
        'Electronics': ['Phones', 'Laptops', 'Tablets', 'Headphones', 'Cameras'],
        'Furniture': ['Chairs', 'Tables', 'Desks', 'Bookcases', 'Sofas'],
        'Clothing': ['Shirts', 'Pants', 'Jackets', 'Shoes', 'Dresses'],
        'Accessories': ['Watches', 'Bags', 'Belts', 'Sunglasses', 'Jewelry'],
    }
    segments = ['Consumer', 'Corporate', 'Home Office']
    ship_modes = ['Standard', 'Express', 'Same Day', 'Economy']

    header = "order_id,order_date,region,product_category,sub_category,revenue,profit,quantity,discount,customer_segment,ship_mode"
    data = [header]

    # Span 2 years: 2023 and 2024
    start_date = datetime(2023, 1, 1)
    total_days = 730  # ~2 years

    base_prices: dict[str, int] = {
        "Electronics": 250, "Furniture": 180, "Clothing": 60, "Accessories": 35
    }

    # Seasonal multipliers by month (1-indexed)
    seasonal = {
        1: 0.8, 2: 0.75, 3: 0.9, 4: 0.95, 5: 1.0, 6: 1.05,
        7: 0.9, 8: 0.95, 9: 1.1, 10: 1.15, 11: 1.3, 12: 1.5
    }

    # Regional bias for certain categories
    region_bias = {
        'East': {'Electronics': 1.2, 'Clothing': 1.1},
        'West': {'Electronics': 1.3, 'Accessories': 1.2},
        'North': {'Furniture': 1.2, 'Clothing': 1.15},
        'South': {'Accessories': 1.1, 'Furniture': 1.1},
    }

    for i in range(1, 501):
        order_id = f"ORD-{1000 + i}"
        day_offset = random.randint(0, total_days)
        order_date_dt = start_date + timedelta(days=day_offset)
        order_date = order_date_dt.strftime("%Y-%m-%d")
        month = order_date_dt.month

        region = random.choice(regions)
        category = random.choice(categories)
        sub_cat = random.choice(sub_categories[category])
        quantity = random.randint(1, 25)
        discount = round(random.choice([0, 0, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3]), 2)
        ship_mode = random.choice(ship_modes)
        segment = random.choice(segments)

        # Calculate revenue with seasonal and regional patterns
        base = base_prices[category]
        s_mult = seasonal.get(month, 1.0)
        r_bias = region_bias.get(region, {}).get(category, 1.0)
        revenue = round(base * quantity * random.uniform(0.8, 1.3) * s_mult * r_bias * (1 - discount), 2)

        # Profit margin varies by category and discount
        margin = random.uniform(0.1, 0.35) - discount * 0.5
        profit = round(revenue * max(margin, -0.15), 2)

        data.append(f"{order_id},{order_date},{region},{category},{sub_cat},{revenue},{profit},{quantity},{discount},{segment},{ship_mode}")

    return "\n".join(data)

if __name__ == "__main__":
    with open("sales.csv", "w") as f:
        f.write(generate_example_data())
    print("Generated sales.csv with 500 rows of realistic data.")
