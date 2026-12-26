"use client";

import AnimatedAvatarGroup from "@repo/smoothui/components/animated-avatar-group";
import { getAvatarUrl } from "@smoothui/data";
import { somePeople } from "@smoothui/data/people";

const avatars = somePeople(8).map((person) => ({
  alt: person.name,
  src: getAvatarUrl(person.avatar),
}));

const AnimatedAvatarGroupDemo = () => (
  <div className="flex w-full justify-center px-4">
    <AnimatedAvatarGroup avatars={avatars} maxVisible={5} size={48} />
  </div>
);

export default AnimatedAvatarGroupDemo;
