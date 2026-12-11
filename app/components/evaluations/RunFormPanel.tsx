"use client";

import type { ReactNode } from "react";
import { Modal } from "@/app/components/ui";

interface RunFormPanelProps {
  width: number;
  title: string;
  isModalOpen: boolean;
  onCloseModal: () => void;
  children: ReactNode;
}

export default function RunFormPanel({
  width,
  title,
  isModalOpen,
  onCloseModal,
  children,
}: RunFormPanelProps) {
  return (
    <>
      <div
        className="hidden lg:flex shrink-0 border-l flex-col overflow-hidden bg-bg-primary border-border"
        style={{ width: `${width}px` }}
      >
        {children}
      </div>

      <Modal
        open={isModalOpen}
        onClose={onCloseModal}
        title={title}
        maxWidth="max-w-2xl"
        maxHeight="max-h-[90vh]"
      >
        {children}
      </Modal>
    </>
  );
}
