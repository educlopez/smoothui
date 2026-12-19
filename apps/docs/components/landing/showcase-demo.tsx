"use client";

import { IslandTourDemo } from "@docs/examples/dynamic-island";
import FieldPassportDemo from "@docs/examples/field-passport";
import InvoicePleatDemo from "@docs/examples/invoice-pleat";
import PowerOffSlideDemo from "@docs/examples/power-off-slide";
import {
  METADATA_DESCRIPTION,
  METADATA_DETAILS,
  METADATA_SCENE,
  PHOTO_TABS,
  sceneSrc,
} from "@docs/examples/shared/demo-fixtures";
import ApricotVeil from "@repo/smoothui/components/apricot-veil";
import BarcodeScan from "@repo/smoothui/components/barcode-scan";
import GelType from "@repo/smoothui/components/gel-type";
import ImageMetadataPreview from "@repo/smoothui/components/image-metadata-preview";
import MeadowType from "@repo/smoothui/components/meadow-type";
import NumberFlow from "@repo/smoothui/components/number-flow";
import PhotoStack, {
  type PhotoStackPhoto,
} from "@repo/smoothui/components/photo-stack";
import Phototab, { type PhototabTab } from "@repo/smoothui/components/phototab";
import UserAccountAvatar from "@repo/smoothui/components/user-account-avatar";
import { getImageKitUrl } from "@smoothui/data";
import { castAnimals, castPeople } from "@smoothui/data/cast";
import { somePeople } from "@smoothui/data/people";
import { Mountain, TreePine, Waves } from "lucide-react";
import { useState } from "react";

const [AVATAR_PERSON] = somePeople(1, 7);
const SCENE = `${METADATA_SCENE.src}?tr=w-800,f-auto`;
function CounterDemo() {
  const [value, setValue] = useState(128);
  return (
    <div className="flex min-h-52 items-center justify-center">
      <NumberFlow onChange={setValue} value={value} />
    </div>
  );
}

function MetadataDemo() {
  const [message, setMessage] = useState("");
  const share = async () => {
    try {
      await navigator.clipboard.writeText(SCENE);
      setMessage("Image link copied.");
    } catch {
      setMessage("Unable to copy the image link.");
    }
  };
  return (
    <div
      data-metadata-stage
      className="relative flex h-[520px] w-full items-center justify-center px-4 [&>div]:max-w-[300px]"
    >
      <ImageMetadataPreview
        imageSrc={SCENE}
        alt={METADATA_SCENE.alt}
        filename={`${METADATA_SCENE.id}.webp`}
        description={METADATA_DESCRIPTION}
        metadata={METADATA_DETAILS}
        onShare={share}
      />
      <p
        className="absolute inset-x-0 bottom-0 text-center text-muted-foreground text-xs"
        role="status"
      >
        {message}
      </p>
    </div>
  );
}

export function ShowcaseDemo({ slug }: { slug: string }) {
  if (slug === "gel-type") {
    return <GelType className="h-56 w-full" text="GEL" />;
  }

  if (slug === "barcode-scan") {
    return (
      <div className="@container flex w-full justify-center">
        <BarcodeScan
          className="font-medium text-[min(13cqi,4rem)] leading-none tracking-[-.065em]"
          code="42.08.17.26"
          label="checkout"
        />
      </div>
    );
  }

  if (slug === "apricot-veil") {
    return <ApricotVeil className="absolute inset-0 rounded-xl" grain={0.25} />;
  }
  if (slug === "meadow-type") {
    return <MeadowType className="max-w-80" text="Welcome" />;
  }
  if (slug === "user-account-avatar") {
    return <AvatarDemo />;
  }
  if (slug === "field-passport") {
    return <FieldPassportDemo />;
  }
  if (slug === "invoice-pleat") {
    return <InvoicePleatDemo />;
  }
  if (slug === "power-off-slide") {
    return <PowerOffSlideDemo />;
  }
  if (slug === "dynamic-island") {
    return <IslandTourDemo autoplay />;
  }
  if (slug === "number-flow") {
    return <CounterDemo />;
  }
  if (slug === "phototab") {
    return <PhototabDemo />;
  }
  if (slug === "photo-stack") {
    return <PhotoStackDemo />;
  }
  return <MetadataDemo />;
}

const PHOTO_TAB_ICONS = [
  <Mountain key="mountain" />,
  <Waves key="waves" />,
  <TreePine key="trees" />,
];

function PhototabDemo() {
  const tabs: PhototabTab[] = PHOTO_TABS.map((tab, index) => ({
    icon: PHOTO_TAB_ICONS[index],
    image: sceneSrc(tab.scene, "w-600,h-600"),
    name: tab.name,
  }));
  return (
    <div className="flex w-full justify-center">
      <Phototab
        height={360}
        tabListClassName="translate-y-0! md:translate-y-0!"
        tabs={tabs}
      />
    </div>
  );
}

const STACK_PHOTOS: PhotoStackPhoto[] = [
  castPeople[0],
  castPeople[3],
  castPeople[13],
  ...castAnimals.slice(0, 1),
].map((image) => ({
  alt: image.alt,
  id: image.id,
  name: image.name,
  role: image.role,
  src: `${image.src}?tr=w-640,h-800,f-auto`,
}));

function PhotoStackDemo() {
  return (
    <div className="flex items-center justify-center py-4">
      <PhotoStack className="-translate-x-2.5" photos={STACK_PHOTOS} />
    </div>
  );
}

function AvatarDemo() {
  const [user, setUser] = useState({
    avatar: getImageKitUrl(AVATAR_PERSON.avatar, {
      format: "auto",
      height: 96,
      width: 96,
    }),
    email: AVATAR_PERSON.email,
    name: AVATAR_PERSON.name,
  });
  const [order, setOrder] = useState("");
  return (
    <div className="flex w-full items-center justify-center">
      <UserAccountAvatar
        user={user}
        onProfileSave={setUser}
        onOrderView={setOrder}
        orders={[
          {
            date: "2026-09-19",
            id: "ORD100",
            progress: 100,
            status: "delivered",
          },
        ]}
      />
      {order ? (
        <p role="status" className="sr-only">
          Selected order {order}
        </p>
      ) : null}
    </div>
  );
}
