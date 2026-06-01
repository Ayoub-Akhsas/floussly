"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Receipt, Wallet } from "lucide-react";
import { ScanReceiptButton } from "@/components/expenses/scan-receipt-button";
import type { ScanResult } from "@/components/expenses/scan-receipt-button";
import { Button } from "@/components/ui/button";

interface ExpandableSpeedDialProps {
  onAddExpense: () => void;
  onAddIncome: () => void;
  onScanComplete: (data: ScanResult) => void;
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.04,
      staggerDirection: -1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.8 },
  visible: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 20, scale: 0.8 },
};

export function ExpandableSpeedDial({ onAddExpense, onAddIncome, onScanComplete }: ExpandableSpeedDialProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-30"
            onClick={() => setIsExpanded(false)}
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-3">
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              key="sub-buttons"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex flex-col items-center gap-3"
            >
              <motion.div key="scan-receipt" variants={itemVariants}>
                <ScanReceiptButton
                  isFloating
                  onScanComplete={(data) => {
                    onScanComplete(data);
                    setIsExpanded(false);
                  }}
                />
              </motion.div>
              <motion.div key="add-income" variants={itemVariants}>
                <Button
                  size="icon"
                  className="h-12 w-12 rounded-full shadow-lg"
                  onClick={() => {
                    onAddIncome();
                    setIsExpanded(false);
                  }}
                >
                  <Wallet className="h-6 w-6" />
                </Button>
              </motion.div>
              <motion.div key="add-expense" variants={itemVariants}>
                <Button
                  size="icon"
                  className="h-12 w-12 rounded-full shadow-lg"
                  onClick={() => {
                    onAddExpense();
                    setIsExpanded(false);
                  }}
                >
                  <Receipt className="h-6 w-6" />
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          animate={{ rotate: isExpanded ? 45 : 0 }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/80"
        >
          <Plus className="h-6 w-6" />
        </motion.button>
      </div>
    </>
  );
}
