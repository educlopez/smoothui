# Community marks

## Social profile images

Public avatars from the linked posts, used to identify their authors.
EveryDev.ai posted on both platforms; its avatar comes from the same account on [X](https://x.com/EveryDevAi/status/2133578245031493819).

- `people/kunika.jpg`: https://x.com/Kunika34979994/status/2129188755630411912
- `people/globbodev.jpg`: https://www.threads.com/@globbodev/post/DfvC7OVDG4s
- `people/brandon.jpg`: https://x.com/Monkeystiks/status/2117792142525346101
- `people/nodagu7.jpg`: https://www.threads.com/@nodagu7/post/Dfk8jNpAYdg
- `people/everydev.jpg`: https://www.threads.com/@everydev.ai/post/DhDc7GGG3ww
- `people/onix.jpg`: https://x.com/onix_react/status/2090411058070450584
- `people/ram.jpg`: https://www.threads.com/@rammcodes_/post/DJPAuOvSQx3
- `people/rits.jpg`: https://x.com/DeyRitoja/status/2099012840061378801
- `people/mudasir.jpg`: https://x.com/mudasirbuilds/status/2019660671076774373
- `people/coliss.png`: https://x.com/colisscom/status/1934409787250520488
- `people/nuup.jpeg`: https://x.com/NuupSistemas/status/1937204208220151945
- `people/vibecodingid.jpg`: https://www.threads.com/@vibecodingid/post/DcBj9wQge37

## Publisher marks

- `trae.png`: https://trae-forum-cdn.trae.com.cn/prod/optimized/1X/d9765b8b97a534fd27692b53d6a606609b015051_2_180x180.png (forum.trae.cn)
- `mainstream.png`: https://mainstream.dev/favicon.png

Assets are original marks from the linked publishers, retained for identification of existing coverage links. Retrieved 2026-09-11; no generated or reconstructed marks.

- `peerlist.png`: https://dqy38fnwh4fqs.cloudfront.net/website/assets/peerlist-full-name-logo.png (linked by peerlist.io)
- `dev.png`: https://dev-to-uploads.s3.amazonaws.com/uploads/articles/8j7kvp660rqzt99zui8e.png (linked by dev.to)
- `tailkits.svg`: https://tailkits.com/_ipx/_/logo.svg
- `all-shadcn.png`: https://allshadcn.b-cdn.net/android-chrome-192x192.png
- `tailwind-resources.svg`: https://tailwindresources.com/images/logo/logo.svg
- `shadcn-templates.svg`: https://shadcntemplates.com/logo/logo.svg
- `builtatlightspeed.png`: pre-existing local publisher icon from builtatlightspeed.com, retained. The official white SVG request returned HTTP429; no replacement was invented.

Other pre-existing coverage assets remain untouched.

## Carousel motion

The landing carousel adapts the overlapping-row and staggered enter/exit pattern
from the user-supplied `logos-carousel.zip` Devouring Details prototype. Only its
animation/layout approach is reused: sample brand graphics, bundled fonts, and
`system.css` are not imported. The production adaptation preserves the overlapping staggered row cycle.
Hover, keyboard focus, document visibility and reduced-motion preferences gate
animation. The pause control is visually hidden until keyboard focus; manual
pause exposes the complete set of seven links. No sample brands are reused.
