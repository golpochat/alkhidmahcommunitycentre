"use client";

import { useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SerializedClass } from "@/lib/classes";
import { EDUCATION_API_PATH } from "@/lib/constants";
import type { SerializedEvent } from "@/lib/events";

interface AdminRegistrationRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  type: "class" | "event";
  programmeTitle: string;
  createdAt: string;
}

export function AdminRegistrationsManager() {
  const [registrations, setRegistrations] = useState<AdminRegistrationRow[]>([]);
  const [classes, setClasses] = useState<SerializedClass[]>([]);
  const [events, setEvents] = useState<SerializedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("all");
  const [classId, setClassId] = useState("all");
  const [eventId, setEventId] = useState("all");
  const today = format(new Date(), "yyyy-MM-dd");
  const [dateFilter, setDateFilter] = useState<"today" | "all" | "custom">("today");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const queryFrom = dateFilter === "all" ? "" : dateFilter === "today" ? today : from;
  const queryTo = dateFilter === "all" ? "" : dateFilter === "today" ? today : to;

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (type !== "all") params.set("type", type);
    if (type !== "event" && classId !== "all") params.set("classId", classId);
    if (type !== "class" && eventId !== "all") params.set("eventId", eventId);
    if (queryFrom) params.set("from", queryFrom);
    if (queryTo) params.set("to", queryTo);
    return params.toString();
  }, [type, classId, eventId, queryFrom, queryTo]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [registrationsResponse, classesResponse, eventsResponse] =
          await Promise.all([
            fetch(`/api/admin/registrations${queryString ? `?${queryString}` : ""}`),
            fetch(EDUCATION_API_PATH),
            fetch("/api/events?includePast=true"),
          ]);

        if (registrationsResponse.ok) {
          const data = await registrationsResponse.json();
          setRegistrations(Array.isArray(data) ? data : []);
        }

        if (classesResponse.ok) {
          const data = await classesResponse.json();
          setClasses(Array.isArray(data) ? data : []);
        }

        if (eventsResponse.ok) {
          const data = await eventsResponse.json();
          setEvents(Array.isArray(data) ? data : []);
        }
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [queryString]);

  async function handleExport() {
    const response = await fetch(
      `/api/admin/registrations${queryString ? `?${queryString}` : ""}`,
      { method: "POST" }
    );

    if (!response.ok) return;

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "registrations.csv";
    link.click();
    window.URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="sr-only">Registrations</h1>
        <Button onClick={handleExport} variant="outline" className="border-gold text-gold">
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="font-heading text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select
              value={type}
              onValueChange={(value) => {
                setType(value ?? "all");
                setClassId("all");
                setEventId("all");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="class">Classes</SelectItem>
                <SelectItem value="event">Events</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {type !== "event" ? (
            <div className="space-y-2">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(value) => setClassId(value ?? "all")}>
                <SelectTrigger>
                  <SelectValue placeholder="All classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {classes.map((classItem) => (
                    <SelectItem key={classItem.id} value={classItem.id}>
                      {classItem.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {type !== "class" ? (
            <div className="space-y-2">
              <Label>Event</Label>
              <Select value={eventId} onValueChange={(value) => setEventId(value ?? "all")}>
                <SelectTrigger>
                  <SelectValue placeholder="All events" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {events.map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="space-y-2 md:col-span-2">
            <Label>Date range</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={dateFilter === "today" ? "default" : "outline"}
                className={dateFilter === "today" ? "btn-gold" : "border-gold text-gold"}
                onClick={() => {
                  setDateFilter("today");
                  setFrom(today);
                  setTo(today);
                }}
              >
                Today
              </Button>
              <Button
                type="button"
                variant={dateFilter === "all" ? "default" : "outline"}
                className={dateFilter === "all" ? "btn-gold" : "border-gold text-gold"}
                onClick={() => setDateFilter("all")}
              >
                All dates
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="from">From</Label>
            <Input
              id="from"
              type="date"
              value={dateFilter === "today" ? today : from}
              disabled={dateFilter === "all"}
              onChange={(e) => {
                setDateFilter("custom");
                setFrom(e.target.value);
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="to">To</Label>
            <Input
              id="to"
              type="date"
              value={dateFilter === "today" ? today : to}
              disabled={dateFilter === "all"}
              onChange={(e) => {
                setDateFilter("custom");
                setTo(e.target.value);
              }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="admin-table-wrap">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="admin-table-col-hide-md">Email</TableHead>
                <TableHead className="admin-table-col-hide-lg">Phone</TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {registrations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    No registrations found.
                  </TableCell>
                </TableRow>
              ) : (
                registrations.map((registration) => (
                  <TableRow key={`${registration.type}-${registration.id}`}>
                    <TableCell className="admin-table-title-cell">{registration.name}</TableCell>
                    <TableCell className="admin-table-col-hide-md">{registration.email}</TableCell>
                    <TableCell className="admin-table-col-hide-lg">{registration.phone || "—"}</TableCell>
                    <TableCell>{registration.programmeTitle}</TableCell>
                    <TableCell>
                      {format(parseISO(registration.createdAt), "d MMM yyyy HH:mm")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
