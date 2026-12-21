"use client";

import AnimatedAvatarGroup from "@repo/smoothui/components/animated-avatar-group";
import { somePeople } from "@smoothui/data/people";

const avatars = somePeople(8).map((person) => ({
  alt: person.name,
  src: `${person.avatar}?tr=w-150,h-150,f-auto`,
}));

const AnimatedAvatarGroupDemo = () => (
  <div className="flex w-full justify-center px-4">
    <AnimatedAvatarGroup avatars={avatars} maxVisible={5} size={48} />
  </div>
);

export default AnimatedAvatarGroupDemo;
