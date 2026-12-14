/**
 * Generic List component for rendering arrays of items.
 *
 * @template T - The type of the items in the list.
 * @param props.items - Array of items to render.
 * @param props.renderItem - Function to render each item. The returned element MUST have a unique `key` prop.
 * @param props.emptyState - Optional node to render if the list is empty.
 * @param props.className - Optional class name for custom styling.
 *
 * @example
 * <List
 *   items={users}
 *   renderItem={(user) => <UserCard key={user.id} user={user} />}
 *   emptyState={<div>No users found.</div>}
 * />
 */
export function List<T>({
  items,
  renderItem,
  emptyState = null,
  className = "",
  "data-testid": dataTestId,
}: {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
  className?: string;
  "data-testid": string;
}) {
  if (!items.length) return <>{emptyState}</>;
  return (
    <ul
      className={`v2-list ${className}`}
      data-testid={dataTestId}
    >
      {items.map((item, index) => renderItem(item, index))}
    </ul>
  );
}

export default List;
