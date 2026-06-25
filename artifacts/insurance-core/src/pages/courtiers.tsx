import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useGetBrokers } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, MapPin, ShieldCheck, Phone, Building } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function BrokerRowSkeleton() {
  return (
    <TableRow>
      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
      <TableCell><Skeleton className="h-5 w-28 rounded-full" /></TableCell>
    </TableRow>
  );
}

const cities = [
  "Yaoundé", "Douala", "Bafoussam", "Ngaoundéré", "Bertoua",
  "Maroua", "Garoua", "Kribi", "Bamenda", "Limbe", "Ebolowa",
  "Buea", "Edéa", "Mbalmayo", "Foumban", "Nkongsamba", "Meiganga",
];

export default function Courtiers() {
  const [search, setSearch] = useState("");
  const [localite, setLocalite] = useState("");
  const [selectedCity, setSelectedCity] = useState("");

  const { data: brokersData, isLoading } = useGetBrokers({
    search: search || undefined,
    localite: (selectedCity || localite) || undefined,
    limit: 200,
  });

  const total = brokersData?.total ?? 0;
  const displayed = brokersData?.data.length ?? 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary/10 via-background to-blue-50/40 py-16 border-b overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-primary/5"
              style={{
                width: 80 + i * 40,
                height: 80 + i * 40,
                left: `${10 + i * 15}%`,
                top: `${20 + (i % 3) * 25}%`,
              }}
              animate={{ y: [0, -10, 0], scale: [1, 1.05, 1] }}
              transition={{ duration: 3 + i, repeat: Infinity, delay: i * 0.5 }}
            />
          ))}
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
          >
            <div className="flex items-center gap-4 mb-4">
              <motion.div
                className="bg-primary/10 p-3 rounded-2xl"
                whileHover={{ scale: 1.1, rotate: 5 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <ShieldCheck className="w-8 h-8 text-primary" />
              </motion.div>
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold">Annuaire des Courtiers Agréés</h1>
                <div className="text-muted-foreground mt-1 text-sm">
                  {isLoading ? (
                    <Skeleton className="h-4 w-48" />
                  ) : (
                    <motion.span
                      key={total}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <span className="font-bold text-primary">{total} courtiers</span>
                      {" "}agréés MINFI 2026 · Registre officiel du Cameroun
                    </motion.span>
                  )}
                </div>
              </div>
            </div>
            <p className="text-muted-foreground max-w-2xl">
              Tous les courtiers listés ci-dessous sont officiellement agréés par le Ministère des Finances (MINFI)
              du Cameroun pour l'exercice 2026, conformément aux dispositions du Code des Assurances.
            </p>
          </motion.div>

          {/* City quick filters */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-6 flex flex-wrap gap-2"
          >
            <button
              onClick={() => setSelectedCity("")}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                selectedCity === ""
                  ? "bg-primary text-white shadow-sm shadow-primary/30"
                  : "bg-muted hover:bg-muted/80 text-foreground/70"
              }`}
            >
              Toutes les villes
            </button>
            {cities.map(city => (
              <motion.button
                key={city}
                onClick={() => setSelectedCity(city === selectedCity ? "" : city)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  selectedCity === city
                    ? "bg-primary text-white shadow-sm shadow-primary/30"
                    : "bg-muted hover:bg-primary/10 hover:text-primary text-foreground/70"
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {city}
              </motion.button>
            ))}
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-8">
        {/* Search bar */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col md:flex-row gap-4 mb-6"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par société ou responsable..."
              className="pl-10 bg-card border-border/60 focus:border-primary/50 transition-colors"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="relative md:w-64">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Ville ou localité..."
              className="pl-10 bg-card border-border/60 focus:border-primary/50 transition-colors"
              value={localite}
              onChange={(e) => { setLocalite(e.target.value); setSelectedCity(""); }}
            />
          </div>
        </motion.div>

        {/* Count */}
        <AnimatePresence mode="wait">
          {!isLoading && brokersData && (
            <motion.p
              key={`${displayed}-${total}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-sm text-muted-foreground mb-4 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-green-500" />
              <span>
                <strong>{displayed}</strong> courtier{displayed > 1 ? "s" : ""} affiché{displayed > 1 ? "s" : ""}
                {total !== displayed && <span className="text-muted-foreground/70"> sur {total} au total</span>}
              </span>
            </motion.p>
          )}
        </AnimatePresence>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-card border border-border/60 rounded-2xl overflow-hidden shadow-sm"
        >
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="w-[130px] font-semibold">
                  <div className="flex items-center gap-1.5"><Building className="w-3.5 h-3.5" />N° Agrément</div>
                </TableHead>
                <TableHead className="font-semibold">Société</TableHead>
                <TableHead className="font-semibold">Responsable</TableHead>
                <TableHead className="font-semibold">
                  <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />Localité</div>
                </TableHead>
                <TableHead className="font-semibold">
                  <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />Contact</div>
                </TableHead>
                <TableHead className="font-semibold">Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(10)].map((_, i) => <BrokerRowSkeleton key={i} />)
              ) : brokersData?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex flex-col items-center gap-3 text-muted-foreground"
                    >
                      <ShieldCheck className="w-10 h-10 opacity-20" />
                      <div>
                        <p className="font-medium">Aucun courtier trouvé</p>
                        <p className="text-sm opacity-70">Essayez d'autres critères de recherche</p>
                      </div>
                    </motion.div>
                  </TableCell>
                </TableRow>
              ) : (
                brokersData?.data.map((broker, i) => (
                  <motion.tr
                    key={broker.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.015, 0.4), type: "spring", stiffness: 300, damping: 24 }}
                    className="hover:bg-muted/30 border-b last:border-0 group cursor-default transition-colors"
                  >
                    <TableCell className="font-mono text-sm text-primary font-bold">{broker.numero}</TableCell>
                    <TableCell className="font-semibold group-hover:text-primary transition-colors">{broker.societe}</TableCell>
                    <TableCell className="text-muted-foreground">{broker.responsable || "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{broker.localite}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {broker.telephone || broker.bp || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-green-100 text-green-700 border-green-200 gap-1 text-xs font-medium">
                        <ShieldCheck className="w-3 h-3" />Agréé MINFI 2026
                      </Badge>
                    </TableCell>
                  </motion.tr>
                ))
              )}
            </TableBody>
          </Table>
        </motion.div>

        {/* Stats footer */}
        {!isLoading && total > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4"
          >
            {[
              { label: "Total agréés", value: total, icon: ShieldCheck, color: "text-green-600" },
              { label: "Villes couvertes", value: cities.length, icon: MapPin, color: "text-blue-600" },
              { label: "Yaoundé", value: brokersData?.data.filter(b => b.localite === "Yaoundé").length || 0, icon: Building, color: "text-primary" },
              { label: "Douala", value: brokersData?.data.filter(b => b.localite === "Douala").length || 0, icon: Building, color: "text-primary" },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="bg-card border border-border/60 rounded-xl p-4 flex items-center gap-3"
              >
                <stat.icon className={`w-5 h-5 ${stat.color} shrink-0`} />
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
