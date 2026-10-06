import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/legal-page-shell';

export const metadata: Metadata = {
  title: 'Terms & Conditions — SmartHire Hub',
  description:
    'Terms and Conditions for using SmartHire Hub with PESO Sto. Tomas, Batangas.'
};

export default function TermsPage() {
  return (
    <LegalPageShell
      eyebrow="PESO Sto. Tomas"
      title="Terms & Conditions"
      subtitle="Rules for using SmartHire Hub, the employment facilitation platform of PESO Sto. Tomas and the City of Sto. Tomas, Batangas."
      icon="terms"
      intro="Last updated: September 16, 2026. By accessing or using SmartHire Hub, you agree to these Terms & Conditions."
      left={
        <>
          <section>
            <h2>1. Acceptance of terms</h2>
            <p>
              These Terms govern your use of SmartHire Hub (the “Platform”),
              operated in connection with the Public Employment Service Office
              (PESO) of the City of Sto. Tomas, Batangas. If you do not agree, do
              not use the Platform.
            </p>
          </section>

          <section>
            <h2>2. Purpose of the platform</h2>
            <p>
              SmartHire Hub helps connect job seekers with public and private
              employment opportunities in Sto. Tomas and supports PESO employment
              facilitation. The Platform may use AI-assisted matching tools to
              support — not replace — human decision-making by applicants,
              employers, and PESO staff.
            </p>
          </section>

          <section>
            <h2>3. Eligibility and accounts</h2>
            <ul>
              <li>
                You must provide accurate, complete, and up-to-date registration
                information.
              </li>
              <li>
                You are responsible for safeguarding your account credentials and
                for activity under your account.
              </li>
              <li>
                Roles (applicant, employer, admin) have different permissions. Do
                not attempt to access features outside your authorized role.
              </li>
            </ul>
          </section>

          <section>
            <h2>4. Applicant and employer responsibilities</h2>
            <ul>
              <li>
                Applicants must submit truthful résumés, PDS, and application
                materials they are authorized to share.
              </li>
              <li>
                Employers must post lawful, accurate job information and process
                applicant data only for legitimate hiring purposes.
              </li>
              <li>
                You must not upload content that is illegal, fraudulent,
                defamatory, discriminatory, or that infringes another person’s
                rights or privacy.
              </li>
            </ul>
          </section>

          <section>
            <h2>5. Uploads and documents</h2>
            <p>
              Files you upload (including résumés, PDS, logos, and supporting
              documents) may be stored and processed to deliver Platform
              services. You represent that you have the right to upload such
              materials and that they do not contain unauthorized third-party
              personal data except as permitted by law and with proper authority
              or consent.
            </p>
          </section>

          <section>
            <h2>6. AI matching and no employment guarantee</h2>
            <p>
              Match scores, recommendations, rankings, and related insights are
              assistive tools only. They do not guarantee interview, hiring, or
              any employment outcome. Final decisions remain with employers,
              applicants, and authorized PESO/LGU personnel, as applicable.
            </p>
          </section>

          <section>
            <h2>7. Acceptable use</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Use the Platform for fraud, identity misuse, or unlawful activity</li>
              <li>Harass users or post harmful or abusive content</li>
              <li>
                Attempt unauthorized access, disrupt services, scrape data
                abusively, or interfere with security controls
              </li>
              <li>
                Misrepresent your identity, qualifications, or company affiliation
              </li>
            </ul>
          </section>
        </>
      }
      right={
        <>
          <section>
            <h2>8. Intellectual property</h2>
            <p>
              Platform branding, interface, and official content remain the
              property of their respective owners, including the City Government
              of Sto. Tomas / PESO and platform operators, except for content you
              lawfully upload. You retain ownership of your uploaded materials,
              subject to the license needed for us to operate the Platform.
            </p>
          </section>

          <section>
            <h2>9. Privacy</h2>
            <p>
              Personal data is handled under our{' '}
              <a href="/privacy">Privacy Policy</a>, consistent with the City of
              Sto. Tomas privacy notice and the Data Privacy Act of 2012.
            </p>
          </section>

          <section>
            <h2>10. Limitation of liability</h2>
            <p>
              SmartHire Hub is provided as an employment facilitation and matching
              tool. To the fullest extent permitted by law, the City Government of
              Sto. Tomas, PESO Sto. Tomas, and Platform operators are not liable
              for indirect, incidental, or consequential damages arising from use
              of the Platform, job outcomes, or third-party employer/applicant
              conduct. Use of the Platform does not by itself create an employment
              contract.
            </p>
          </section>

          <section>
            <h2>11. Changes to these terms</h2>
            <p>
              We may update these Terms to reflect service, legal, or operational
              changes. Continued use after updates constitutes acceptance of the
              revised Terms. Material changes may be highlighted on the Platform.
            </p>
          </section>

          <section>
            <h2>12. Governing law</h2>
            <p>
              These Terms are governed by the laws of the Republic of the
              Philippines. Venue for disputes relating to the Platform shall be
              appropriate courts in the City of Sto. Tomas, Batangas, unless
              otherwise required by law.
            </p>
          </section>

          <section>
            <h2>13. Contact</h2>
            <ul>
              <li>
                <strong>PESO / City Hall:</strong> Gov. Malvar St., Poblacion 1,
                City of Sto. Tomas, Batangas 4234
              </li>
              <li>
                <strong>Telephone:</strong> (043) 784-8022
              </li>
              <li>
                <strong>Hours:</strong> Monday–Friday, 8:00 AM – 5:00 PM
              </li>
              <li>
                <strong>Privacy inquiries:</strong> dpo@cityofstotomas.gov.ph
              </li>
            </ul>
          </section>
        </>
      }
    />
  );
}
