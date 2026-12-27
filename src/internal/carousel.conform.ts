// Generated from carousel.d.rx by scripts/gen-dts.mjs. Do not edit.
// An error here means the declaration and the implementation disagree: fix whichever is wrong.
import type { Accessor } from "solid-js";

type Implementation = typeof import("./impl/carousel.ts");
type Conforms<Actual extends Declared, Declared> = Actual;
export type CarouselAlign = import("./impl/carousel.ts").CarouselAlign;
export type CarouselLayout = import("./impl/carousel.ts").CarouselLayout;
export type CarouselOptions = import("./impl/carousel.ts").CarouselOptions;
export type Checked = [
  Conforms<Implementation["createCarousel"], (viewport: Accessor<HTMLElement | undefined>, options: Accessor<CarouselOptions>, onPage: (page: number) => void) => Accessor<CarouselLayout>>,
  Conforms<Implementation["createRotation"], (root: Accessor<HTMLElement | undefined>, playing: Accessor<boolean>, interval: Accessor<number>, page: Accessor<number>, onTurn: () => void) => Accessor<boolean>>,
  Conforms<Implementation["prefersReducedMotion"], () => boolean>,
  Conforms<Implementation["isFocusVisible"], (event: FocusEvent) => boolean>,
];
