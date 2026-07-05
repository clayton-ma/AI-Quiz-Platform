import { Avatar } from "@mantine/core";
import { IconUser } from "@tabler/icons-react";

// a reusable component to create a avatar with initial. if no name, it will use the default icon.
export default function UserAvatar({
  firstname,
  lastname,
  size = 100,
  radius = 100,
  color = "blue",
  ...others
}) {
  return (
    <Avatar {...others} size={size} radius={radius} color={color}>
      {firstname || lastname ? (
        `${firstname?.[0] || ""}${lastname?.[0] || ""}`.toUpperCase()
      ) : (
        <IconUser size={size / 2} />
      )}
    </Avatar>
  );
}
