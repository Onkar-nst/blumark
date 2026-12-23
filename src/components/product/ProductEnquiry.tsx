import type { Product } from "@/data/products";
import LeadForm from "@/components/lead/LeadForm";

// The enquiry form that sits in the left half of the bottom band on every product page.
export default function ProductEnquiry({ product }: { product: Product }) {
  const name = product.model ?? product.name;
  return (
    <div id="enquire" className="h-full scroll-mt-24">
      <LeadForm
        source={product.slug}
        enquiry
        title={<>Enquire about the <span className="whitespace-nowrap">{name}</span></>}
        text="Share your details and our team will get back to you with pricing, availability and the right configuration for your site."
        cta="Send enquiry"
        pendingText="Sending…"
        doneText={`We've received your enquiry for the ${product.name}. Our team will get back to you shortly.`}
        className="h-full"
      />
    </div>
  );
}
