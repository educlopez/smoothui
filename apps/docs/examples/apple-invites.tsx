"use client";

import {
  INVITE_HOSTS,
  INVITES,
  inviteImage,
} from "@docs/examples/shared/demo-fixtures";
import AppleInvites, {
  type Event,
} from "@repo/smoothui/components/apple-invites";
import { useReducedMotion } from "motion/react";

const AVATAR_SIZE = 72;

const demoEvents: Event[] = INVITES.map((invite, index) => ({
  badge: invite.badge,
  id: invite.id,
  image: inviteImage(invite.scene, 640, 900),
  location: invite.location,
  participants: [
    {
      avatar: `${INVITE_HOSTS[index].avatar}?tr=w-${AVATAR_SIZE},h-${AVATAR_SIZE},f-auto`,
    },
  ],
  subtitle: invite.subtitle,
  title: invite.title,
}));

function Example() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex min-h-80 w-full items-center justify-center">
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
