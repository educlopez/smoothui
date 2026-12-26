"use client";

import {
  INVITE_HOSTS,
  INVITES,
  inviteImage,
} from "@docs/examples/shared/demo-fixtures";
import AppleInvites, {
  type Event,
} from "@repo/smoothui/components/apple-invites";
import { getAvatarUrl } from "@smoothui/data";
import { useReducedMotion } from "motion/react";

const demoEvents: Event[] = INVITES.map((invite, index) => ({
  badge: invite.badge,
  id: invite.id,
  image: inviteImage(invite.scene),
  location: invite.location,
  participants: [
    {
      avatar: getAvatarUrl(INVITE_HOSTS[index].avatar),
    },
  ],
  subtitle: invite.subtitle,
  title: invite.title,
}));

function Example() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex min-h-80 w-full items-center justify-center max-sm:overflow-x-clip">
      <AppleInvites
        activeIndex={reduceMotion ? 0 : undefined}
        cardWidth={{ base: 132, lg: 200, md: 180, sm: 152 }}
        events={demoEvents}
        interval={1900}
      />
    </div>
  );
}

export default Example;
