import { useTitle } from '../lib/useLoad.js';

// The same terms customers accept in the mobile app.
const SECTIONS = [
  {
    title: "1. Agreement to Terms & Scope",
    text: "Welcome to PM Marketing Hub. These General Terms and Conditions of Sale (\"Terms\") govern your use of our website, pmmarkethub.com (\"the Site\"), and your purchase of products from us. By creating an account, browsing the Site, or placing an order, you agree to be bound by these Terms in their entirety.",
  },
  {
    title: "2. Privacy Policy",
    text: "Your privacy is important to us. Our Privacy Policy is a separate document that explains how we collect, use, and protect your personal data, including information related to your BVN and payment details. By agreeing to these Terms, you also acknowledge and agree to our Privacy Policy.",
  },
  {
    title: "3. Orders & Pricing",
    text: "3.1. Order Acceptance: Your placement of an order constitutes an offer to purchase. A binding contract is formed only when we dispatch the product to you. We reserve the right, at our sole discretion, to reject or cancel any order for any reason, including but not limited to stock limitations or suspicion of fraudulent activity.\n\n3.2. Pricing & Errors: We strive for accuracy in all product listings. In the event of a significant pricing or typographical error, we will contact you. You will have the option to either purchase the product at its correct price or cancel the order for a full refund of any amount already paid.",
  },
  {
    title: "4. Customer Account & Responsibilities",
    text: "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to provide accurate, current, and complete information and to notify us immediately of any unauthorized use of your account.",
  },
  {
    title: "5. Delivery & Acceptance",
    text: "5.1. Zones & Timelines: Delivery is restricted to the zones specified on our Site. All delivery timelines are good-faith estimates, not guarantees.\n\n5.2. Final Acceptance: It is your responsibility to inspect the product upon delivery. Your acceptance of the item from our delivery agent serves as your final, unconditional confirmation that the product is correct, free from physical damage, and in good working order. Once accepted, the sale is final, and the product cannot be returned.\n\n5.3. Force Majeure: We shall not be liable for delivery delays caused by events beyond our reasonable control, including but not limited to acts of God, public holidays, civil unrest, labour strikes, or natural disasters.",
  },
  {
    title: "6. Prohibited Uses of the Site",
    text: "You agree not to use the Site for any unlawful purpose or to engage in any of the following prohibited activities:\n\n• Attempting to breach the security or authentication measures of the Site.\n• Using any automated process (e.g., \"scraping\") to collect information from the Site.\n• Interfering with the proper working of the Site.\n• Uploading any malicious code, viruses, or worms.",
  },
  {
    title: "7. Intellectual Property",
    text: "All content included on the Site, such as text, graphics, logos, images, and software, is the property of PM Marketing Hub or its suppliers and is protected by Nigerian and international copyright laws. You may not reproduce, distribute, or otherwise use any such content without our express written permission.",
  },
  {
    title: "8. Manufacturer's Warranty",
    text: "All products sold on the Site are covered by the official manufacturer's warranty. PM Marketing Hub facilitates warranty claims as a service but provides no separate or additional warranty.",
  },
  {
    title: "9. Limitation of Liability",
    text: "To the maximum extent permitted by law, PM Marketing Hub, its directors, and its employees shall not be liable for any indirect, incidental, special, or consequential damages resulting from the use or inability to use our products or Site. In all circumstances, our maximum liability for any claim is strictly limited to the total purchase price of the product in question.",
  },
  {
    title: "10. Indemnification",
    text: "You agree to indemnify, defend, and hold harmless PM Marketing Hub from any and all claims, liabilities, expenses, and damages, including reasonable legal fees, arising out of your use of the Site or your breach of these Terms.",
  },
  {
    title: "11. Governing Law & Dispute Resolution",
    text: "11.1. Governing Law: These Terms and any dispute arising from them shall be governed by the laws of the Federal Republic of Nigeria.\n\n11.2. Dispute Resolution: The parties agree to first attempt to resolve any dispute amicably. If unresolved after thirty (30) days, the dispute shall be referred to mediation before proceeding to a court of competent jurisdiction in Enugu State, Nigeria.",
  },
  {
    title: "12. General Provisions",
    text: "12.1. Severability: If any provision of these Terms is deemed unlawful or unenforceable, that provision shall be severed, and the remaining provisions will continue in full force and effect.\n\n12.2. Entire Agreement: These Terms, along with our Privacy Policy and the \"Pay Small Small\" Instalment Purchase Agreement (where applicable), constitute the entire agreement between you and PM Marketing Hub and supersede all prior communications and proposals.",
  },
];

export function Terms() {
  useTitle('Terms and conditions');
  return (
    <article className="text-page">
      <h1>Terms and conditions</h1>
      {SECTIONS.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <p>{section.text}</p>
        </section>
      ))}
    </article>
  );
}
