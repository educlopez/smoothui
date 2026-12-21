import {
  TESTIMONIAL_CENTERS,
  TESTIMONIAL_SIDES,
} from "@docs/lib/home-testimonials";
import Testimonials4 from "@repo/smoothui/blocks/testimonials/testimonials-4";

export default function Testimonials4Demo() {
  return (
    <Testimonials4
      description="Public reactions from developers and designers who explored SmoothUI."
      pages={TESTIMONIAL_CENTERS}
      sideSlots={TESTIMONIAL_SIDES}
    />
  );
}
