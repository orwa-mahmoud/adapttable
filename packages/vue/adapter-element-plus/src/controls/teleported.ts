import { computed, type ComputedRef, onMounted, shallowRef } from "vue";

/**
 * Whether a select's list mounts away from its field. Element Plus renders the
 * closed list too, so a server would send a teleported one apart from the
 * page. The list stays beside its field until the field is mounted, and the
 * server's page holds all of it.
 */
export function useTeleportedList(wanted: () => boolean): ComputedRef<boolean> {
  const mounted = shallowRef(false);
  onMounted(() => {
    mounted.value = true;
  });
  return computed(() => mounted.value && wanted());
}
