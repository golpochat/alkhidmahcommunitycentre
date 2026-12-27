"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDonationMoney } from "@/lib/donation-processing-fee";

interface FitrahRateItem {
  id: string;
  year: number;
  rateEuros: number;
}

export function AdminFitrahRatePanel() {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [rateEuros, setRateEuros] = useState("9");
  const [rates, setRates] = useState<FitrahRateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<FitrahRateItem | null>(null);
  const [editYear, setEditYear] = useState("");
  const [editRateEuros, setEditRateEuros] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function applyRatePayload(data: {
    currentYear?: number;
    rateEuros?: number;
    rates?: FitrahRateItem[];
  }) {
    if (typeof data.currentYear === "number") {
      setYear(String(data.currentYear));
    }
    if (typeof data.rateEuros === "number") {
      setRateEuros(String(data.rateEuros));
    }
    setRates(Array.isArray(data.rates) ? data.rates : []);
  }

  useEffect(() => {
    async function loadRates() {
      setLoading(true);
      try {
        const response = await fetch("/api/admin/fitrah-rate");
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to load Fitrah rates");
        }
        applyRatePayload(data);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load Fitrah rates");
      } finally {
        setLoading(false);
      }
    }

    void loadRates();
  }, []);

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setAdding(true);
    try {
      const response = await fetch("/api/admin/fitrah-rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: Number(year),
          rateEuros: Number(rateEuros),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to add Fitrah rate");
      }
      applyRatePayload(data);
      toast.success("Fitrah rate added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add Fitrah rate");
    } finally {
      setAdding(false);
    }
  }

  function openEdit(item: FitrahRateItem) {
    setEditing(item);
    setEditYear(String(item.year));
    setEditRateEuros(String(item.rateEuros));
  }

  async function handleEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;

    setSavingEdit(true);
    try {
      const response = await fetch(`/api/admin/fitrah-rate/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: Number(editYear),
          rateEuros: Number(editRateEuros),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update Fitrah rate");
      }
      applyRatePayload(data);
      setEditing(null);
      toast.success("Fitrah rate updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update Fitrah rate");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(item: FitrahRateItem) {
    const confirmed = window.confirm(`Delete the ${item.year} Fitrah rate?`);
    if (!confirmed) return;

    setDeletingId(item.id);
    try {
      const response = await fetch(`/api/admin/fitrah-rate/${item.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete Fitrah rate");
      }
      applyRatePayload(data);
      toast.success("Fitrah rate deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete Fitrah rate");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="fitrah-year">Year</Label>
          <Input
            id="fitrah-year"
            type="number"
            min={2000}
            max={2100}
            step={1}
            value={year}
            onChange={(event) => setYear(event.target.value)}
            required
            className="w-28"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fitrah-rate">Rate per person (€)</Label>
          <Input
            id="fitrah-rate"
            type="number"
            min={1}
            max={1000}
            step={1}
            value={rateEuros}
            onChange={(event) => setRateEuros(event.target.value)}
            required
            className="w-36"
          />
        </div>
        <Button type="submit" className="btn-gold" disabled={adding}>
          {adding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Add
        </Button>
      </form>

      <div className="admin-table-wrap">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Year</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead className="admin-table-col-actions text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                  No Fitrah rates yet.
                </TableCell>
              </TableRow>
            ) : (
              rates.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.year}</TableCell>
                  <TableCell>{formatDonationMoney(item.rateEuros, "EUR")}</TableCell>
                  <TableCell className="admin-table-col-actions text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.year} Fitrah rate`}
                      >
                        <Pencil className="h-4 w-4 text-gold" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete ${item.year} Fitrah rate`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <form onSubmit={handleEdit}>
            <DialogHeader>
              <DialogTitle className="font-heading">Edit Fitrah rate</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="fitrah-edit-year">Year</Label>
                <Input
                  id="fitrah-edit-year"
                  type="number"
                  min={2000}
                  max={2100}
                  step={1}
                  value={editYear}
                  onChange={(event) => setEditYear(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fitrah-edit-rate">Rate per person (€)</Label>
                <Input
                  id="fitrah-edit-rate"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={editRateEuros}
                  onChange={(event) => setEditRateEuros(event.target.value)}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" className="btn-gold" disabled={savingEdit}>
                {savingEdit && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
