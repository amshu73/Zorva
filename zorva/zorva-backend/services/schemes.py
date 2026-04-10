def get_eligible_schemes(monthly_income: float, rural_background: bool = False, street_vendor: bool = False) -> list[dict]:
    schemes = [
        {
            "name": "e-Shram",
            "benefit": "₹2L accident insurance + welfare benefits",
            "eligibility_met": True,
            "steps_to_apply": ["Register on e-Shram with Aadhaar", "Link mobile number", "Download UAN card"],
            "link": "https://eshram.gov.in",
        },
        {
            "name": "PM-KISAN",
            "benefit": "₹6,000/year direct transfer",
            "eligibility_met": rural_background,
            "steps_to_apply": ["Verify landholding eligibility", "Apply at CSC or portal", "Link bank account"],
            "link": "https://pmkisan.gov.in",
        },
        {
            "name": "Ayushman Bharat PMJAY",
            "benefit": "₹5L health cover/year",
            "eligibility_met": monthly_income < 30000,
            "steps_to_apply": ["Check family eligibility", "Generate PMJAY card", "Visit empanelled hospital"],
            "link": "https://pmjay.gov.in",
        },
        {
            "name": "PM SVANidhi",
            "benefit": "₹10,000-50,000 collateral-free loan",
            "eligibility_met": street_vendor,
            "steps_to_apply": ["Collect vendor certificate", "Apply via bank or ULB", "Use digital repayment for rebates"],
            "link": "https://pmsvanidhi.mohua.gov.in",
        },
        {
            "name": "PMSBY (Suraksha Bima)",
            "benefit": "₹2L accidental death cover",
            "eligibility_met": True,
            "steps_to_apply": ["Visit bank or mobile banking app", "Opt in for annual auto-debit", "Keep savings balance active"],
            "link": "https://jansuraksha.gov.in",
        },
        {
            "name": "PMJJBY (Jeevan Jyoti)",
            "benefit": "₹2L life insurance",
            "eligibility_met": True,
            "steps_to_apply": ["Enroll through bank", "Complete consent and nominee details", "Enable annual debit"],
            "link": "https://jansuraksha.gov.in",
        },
        {
            "name": "Pradhan Mantri Kaushal Vikas Yojana",
            "benefit": "Free skill certification",
            "eligibility_met": True,
            "steps_to_apply": ["Choose a nearby training partner", "Enroll with ID proof", "Complete assessment and certification"],
            "link": "https://pmkvyofficial.org",
        },
    ]
    return [scheme for scheme in schemes if scheme["eligibility_met"]]
