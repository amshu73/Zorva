from datetime import date

from config import get_settings

try:
    from openai import OpenAI
except Exception:
    OpenAI = None


settings = get_settings()


SYSTEM_PROMPT = """You are a legal expert in Indian gig worker rights and labour law.
Generate a formal deactivation appeal letter for a gig worker in India.
The letter must:
- Open with worker's details and deactivation details
- Reference Code on Social Security 2020, Section 114
- Reference the Supreme Court observation in Rajasthan Gig Workers case
- Cite the Platform Work Directive (EU reference for persuasion)
- Demand written justification for deactivation
- Request reinstatement within 7 working days
- Warn of consumer forum complaint if unresolved
- Be professional, assertive, legally grounded
- End with worker's signature block
Length: 350-450 words. Format as a proper formal letter."""


def fallback_appeal(worker_name: str, platform: str, deactivation_date: date, reason_given: str, worker_statement: str) -> str:
    return f"""To,
The Grievance Redressal Officer
{platform.title()}

Subject: Appeal against deactivation dated {deactivation_date.strftime('%d %B %Y')}

Respected Sir/Madam,

I, {worker_name}, am writing to formally appeal the deactivation of my worker account on {platform.title()} communicated on {deactivation_date.strftime('%d %B %Y')}. The reason communicated to me was: {reason_given}. I respectfully submit that this action has severely affected my livelihood and has been taken without a transparent explanation or a fair opportunity for me to respond.

As a gig worker, I rely on platform access for my daily income and family security. My statement of facts is as follows: {worker_statement}

I wish to place on record that the Code on Social Security, 2020, including Section 114, recognises the need for welfare protections for gig and platform workers. Principles of procedural fairness require that I be informed of the factual basis for any adverse action. I further rely on the Supreme Court's observations in matters concerning Rajasthan gig workers, which emphasise the vulnerability of platform-dependent workers and the need for just treatment. For persuasive value, I also refer to the evolving standards in the EU Platform Work Directive supporting transparency, accountability, and explainability in platform decisions.

In light of the above, I request that you:
1. Provide a written and specific justification for the deactivation decision.
2. Share any rating, complaint, or investigation material relied upon.
3. Reinstate my account within 7 working days pending a fair review.

If this issue is not resolved promptly, I will be constrained to pursue remedies before the appropriate consumer forum and labour authorities, along with any other remedies available in law.

I request your urgent intervention and a written response within 7 working days.

Yours faithfully,

{worker_name}
Registered Gig Worker
"""


def generate_appeal_letter(worker_name: str, platform: str, deactivation_date: date, reason_given: str, worker_statement: str) -> dict:
    if not settings.openai_api_key or not OpenAI:
        return {"content": fallback_appeal(worker_name, platform, deactivation_date, reason_given, worker_statement), "provider": "fallback"}
    try:
        client = OpenAI(api_key=settings.openai_api_key)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": (
                        f"Worker name: {worker_name}\n"
                        f"Platform: {platform}\n"
                        f"Deactivation date: {deactivation_date.isoformat()}\n"
                        f"Reason given: {reason_given}\n"
                        f"Worker statement: {worker_statement}"
                    ),
                },
            ],
            temperature=0.3,
        )
        content = response.choices[0].message.content or ""
        return {"content": content.strip(), "provider": "openai"}
    except Exception:
        return {"content": fallback_appeal(worker_name, platform, deactivation_date, reason_given, worker_statement), "provider": "fallback"}
