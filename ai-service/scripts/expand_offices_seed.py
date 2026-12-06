"""Idempotently extends data/offices_seed.json with Pan-India CSC and District Facilitation Centers."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OFFICES_PATH = ROOT / "data" / "offices_seed.json"

PAN_INDIA_OFFICES = [
    {"name": "Aaple Sarkar Seva Kendra / CSC - Dadar West", "office_type": "CSC", "state": "Maharashtra", "district": "Mumbai", "address": "Gokhale Road, Dadar West, Mumbai, Maharashtra 400028", "latitude": 19.0178, "longitude": 72.8478, "phone": "+91-22-24301100", "hours": "09:30 AM - 06:30 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "student", "housing", "business"]},
    {"name": "Pune District Collectorate Citizen Facilitation Centre", "office_type": "DISTRICT_COLLECTORATE", "state": "Maharashtra", "district": "Pune", "address": "Station Road, Camp, Pune, Maharashtra 411001", "latitude": 18.5204, "longitude": 73.8567, "phone": "+91-20-26122111", "hours": "10:00 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["farmer", "women", "health", "housing", "senior_citizen"]},
    {"name": "Tamil Nadu e-Sevai / TNeGA Centre - T. Nagar", "office_type": "CSC", "state": "Tamil Nadu", "district": "Chennai", "address": "North Usman Road, T. Nagar, Chennai, Tamil Nadu 600017", "latitude": 13.0418, "longitude": 80.2341, "phone": "+91-44-28151200", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["women", "student", "senior_citizen", "health", "business"]},
    {"name": "KarnatakaOne / GramaOne Facilitation Centre - Shivajinagar", "office_type": "CSC", "state": "Karnataka", "district": "Bengaluru Urban", "address": "Infantry Road, Shivajinagar, Bengaluru, Karnataka 560001", "latitude": 12.9716, "longitude": 77.5946, "phone": "+91-80-22261100", "hours": "09:00 AM - 07:00 PM (Mon-Sat)", "scheme_categories": ["women", "student", "business", "housing", "health"]},
    {"name": "MeeSeva Citizen Facilitation Centre - Khairatabad", "office_type": "CSC", "state": "Telangana", "district": "Hyderabad", "address": "Khairatabad Circle, Hyderabad, Telangana 500004", "latitude": 17.4126, "longitude": 78.4610, "phone": "+91-40-23310100", "hours": "09:30 AM - 06:30 PM (Mon-Sat)", "scheme_categories": ["farmer", "women", "student", "health"]},
    {"name": "Bangla Sahayata Kendra (BSK) - Salt Lake", "office_type": "CSC", "state": "West Bengal", "district": "North 24 Parganas", "address": "Sector I, Salt Lake, Kolkata, West Bengal 700064", "latitude": 22.5867, "longitude": 88.4173, "phone": "+91-33-23371100", "hours": "10:00 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["women", "student", "health", "senior_citizen"]},
    {"name": "Digital Gujarat e-Gram / CSC Kendra - Navrangpura", "office_type": "CSC", "state": "Gujarat", "district": "Ahmedabad", "address": "CG Road, Navrangpura, Ahmedabad, Gujarat 380009", "latitude": 23.0365, "longitude": 72.5611, "phone": "+91-79-26401100", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["student", "farmer", "women", "business", "housing"]},
    {"name": "Akshaya e-Centre & District Helpdesk - Statue", "office_type": "CSC", "state": "Kerala", "district": "Thiruvananthapuram", "address": "MG Road, Statue Junction, Thiruvananthapuram, Kerala 695001", "latitude": 8.4974, "longitude": 76.9479, "phone": "+91-471-2331100", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["health", "senior_citizen", "women", "housing"]},
    {"name": "Sewa Kendra Citizen Facilitation Centre - Sector 17", "office_type": "CSC", "state": "Punjab", "district": "Mohali / Chandigarh", "address": "Sector 17 Plaza, Chandigarh 160017", "latitude": 30.7398, "longitude": 76.7827, "phone": "+91-172-2701100", "hours": "09:30 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["women", "senior_citizen", "farmer", "student"]},
    {"name": "UP Jan Seva Kendra (CSC) - Hazratganj", "office_type": "CSC", "state": "Uttar Pradesh", "district": "Lucknow", "address": "Mahatma Gandhi Marg, Hazratganj, Lucknow, Uttar Pradesh 226001", "latitude": 26.8467, "longitude": 80.9462, "phone": "+91-522-2281100", "hours": "09:30 AM - 06:30 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "student", "housing", "business"]},
    {"name": "e-Mitra Kendra & Collectorate Helpdesk - Bani Park", "office_type": "CSC", "state": "Rajasthan", "district": "Jaipur", "address": "Collectorate Circle, Bani Park, Jaipur, Rajasthan 302016", "latitude": 26.9239, "longitude": 75.7989, "phone": "+91-141-2201100", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["farmer", "women", "health", "senior_citizen"]},
    {"name": "Vasudha Kendra / Block Facilitation Centre - Boring Road", "office_type": "CSC", "state": "Bihar", "district": "Patna", "address": "Boring Road Crossing, Patna, Bihar 800001", "latitude": 25.6150, "longitude": 85.1180, "phone": "+91-612-2541100", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["student", "farmer", "women", "housing"]},
    {"name": "MP Online / CM Helpline Facilitation Centre - Arera Hills", "office_type": "DISTRICT_COLLECTORATE", "state": "Madhya Pradesh", "district": "Bhopal", "address": "Arera Hills, Bhopal, Madhya Pradesh 462011", "latitude": 23.2375, "longitude": 77.4244, "phone": "+91-755-2551100", "hours": "10:00 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "health", "housing"]},
    {"name": "Arunodoi & CSC Facilitation Centre - Dispur", "office_type": "CSC", "state": "Assam", "district": "Kamrup Metro", "address": "GS Road, Dispur, Guwahati, Assam 781006", "latitude": 26.1433, "longitude": 91.7898, "phone": "+91-361-2261100", "hours": "09:30 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "health", "student"]},
    {"name": "Delhi e-District Citizen Kendra - Connaught Place", "office_type": "DISTRICT_COLLECTORATE", "state": "Delhi", "district": "New Delhi", "address": "11 Sansad Marg, Connaught Place, New Delhi, Delhi 110001", "latitude": 28.6258, "longitude": 77.2137, "phone": "+91-11-23361100", "hours": "09:30 AM - 05:30 PM (Mon-Fri)", "scheme_categories": ["women", "senior_citizen", "student", "housing", "business"]},
    {"name": "Andhra Pradesh Sachivalayam / Ward Secretariat - Benz Circle", "office_type": "CSC", "state": "Andhra Pradesh", "district": "NTR (Vijayawada)", "address": "MG Road, Benz Circle, Vijayawada, Andhra Pradesh 520010", "latitude": 16.4971, "longitude": 80.6540, "phone": "+91-866-2471100", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["farmer", "women", "student", "health"]},
    {"name": "Jharkhand Pragya Kendra (CSC) - Main Road", "office_type": "CSC", "state": "Jharkhand", "district": "Ranchi", "address": "Albert Ekka Chowk, Main Road, Ranchi, Jharkhand 834001", "latitude": 23.3700, "longitude": 85.3250, "phone": "+91-651-2201100", "hours": "09:30 AM - 06:00 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "housing", "student"]},
    {"name": "Chhattisgarh Lok Seva Kendra - Civil Lines", "office_type": "CSC", "state": "Chhattisgarh", "district": "Raipur", "address": "Collectorate Campus, Civil Lines, Raipur, Chhattisgarh 492001", "latitude": 21.2389, "longitude": 81.6440, "phone": "+91-771-2421100", "hours": "10:00 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "health", "housing"]},
    {"name": "J&K Khidmat Centre (CSC) - Lal Chowk", "office_type": "CSC", "state": "Jammu and Kashmir", "district": "Srinagar", "address": "Residency Road, Lal Chowk, Srinagar, Jammu and Kashmir 190001", "latitude": 34.0736, "longitude": 74.8087, "phone": "+91-194-2451100", "hours": "09:30 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["women", "farmer", "student", "health"]},
    {"name": "Puducherry Common Service Centre - White Town", "office_type": "CSC", "state": "Puducherry", "district": "Puducherry", "address": "Rue Dumas, White Town, Puducherry 605001", "latitude": 11.9310, "longitude": 79.8350, "phone": "+91-413-2331100", "hours": "09:30 AM - 05:30 PM (Mon-Sat)", "scheme_categories": ["student", "women", "senior_citizen", "health"]},
]


def main() -> None:
    existing = json.loads(OFFICES_PATH.read_text(encoding="utf-8"))
    seen = {(o["name"], o["district"], o["office_type"]) for o in existing}
    added = 0
    for o in PAN_INDIA_OFFICES:
        key = (o["name"], o["district"], o["office_type"])
        if key not in seen:
            existing.append(o)
            seen.add(key)
            added += 1
    OFFICES_PATH.write_text(json.dumps(existing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Offices updated: +{added} added (total {len(existing)} offices across India)")


if __name__ == "__main__":
    main()
