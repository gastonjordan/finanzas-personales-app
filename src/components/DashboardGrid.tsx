import { useState, useEffect, ReactNode } from 'react';
import { Resizable } from 're-resizable';
import { GripVertical } from 'lucide-react';

interface GridItem {
  id: string;
  component: ReactNode;
  width: string;
  height: string;
}

interface DashboardGridProps {
  items: GridItem[];
  onLayoutChange?: (items: GridItem[]) => void;
}

export function DashboardGrid({ items: initialItems, onLayoutChange }: DashboardGridProps) {
  const [items, setItems] = useState<GridItem[]>(initialItems);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newItems = [...items];
    const draggedItem = newItems[draggedIndex];
    newItems.splice(draggedIndex, 1);
    newItems.splice(index, 0, draggedItem);
    
    setItems(newItems);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    if (onLayoutChange) {
      onLayoutChange(items);
    }
  };

  const handleResize = (index: number, width: string, height: string) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      width,
      height,
    };
    setItems(newItems);
    if (onLayoutChange) {
      onLayoutChange(newItems);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {items.map((item, index) => (
        <div
          key={item.id}
          draggable
          onDragStart={(e) => handleDragStart(e, index)}
          onDragOver={(e) => handleDragOver(e, index)}
          onDragEnd={handleDragEnd}
          className={`${draggedIndex === index ? 'opacity-50' : ''}`}
        >
          <Resizable
            defaultSize={{
              width: item.width,
              height: item.height,
            }}
            onResizeStop={(e, direction, ref, d) => {
              const newWidth = `${ref.offsetWidth}px`;
              const newHeight = `${ref.offsetHeight}px`;
              handleResize(index, newWidth, newHeight);
            }}
            minWidth="300px"
            minHeight="300px"
            className="relative"
          >
            <div className="h-full">
              {item.component}
            </div>
          </Resizable>
        </div>
      ))}
    </div>
  );
}
