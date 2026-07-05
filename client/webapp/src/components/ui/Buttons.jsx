import { IconDeviceFloppy, IconLock } from "@tabler/icons-react";
import { Button, Group, Anchor } from "@mantine/core";

export function SaveButton({ onClick, ...others }) {
  return (
    <Button
      {...others}
      onClick={onClick}
      leftSection={<IconDeviceFloppy size={18} />}
    >
      Save Changes
    </Button>
  );
}

export function PasswordButton({ label, onClick, ...others }) {
  return (
    <Anchor
      {...others}
      onClick={onClick}
      component="button"
      type="button"
      size="sm"
    >
      <Group gap={4}>
        <IconLock size={14} /> {label}
      </Group>
    </Anchor>
  );
}
