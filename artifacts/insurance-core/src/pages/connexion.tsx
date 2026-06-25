import { useLogin } from "@workspace/api-client-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useLocation, Link } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Shield, Lock, Mail } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export default function Connexion() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const loginMutation = useLogin();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: z.infer<typeof loginSchema>) {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: (res: any) => {
          login(res.token, res.user);
          toast({ title: "Connexion réussie", description: `Bienvenue, ${res.user?.name} !` });
          setLocation("/tableau-de-bord");
        },
        onError: (error: any) => {
          toast({ variant: "destructive", title: "Erreur", description: error?.message || "Identifiants invalides." });
        },
      }
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-blue-50/30 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <Shield className="w-10 h-10 text-primary mx-auto mb-3" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">
            InsuranceCore
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Le portail de l'assurance au Cameroun</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="shadow-xl border-border/60">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl">Se connecter</CardTitle>
              <CardDescription>Accédez à votre espace personnel</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input className="pl-10" type="email" placeholder="votre@email.cm" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mot de passe</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input className="pl-10" type="password" placeholder="••••••••" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full mt-2" disabled={loginMutation.isPending}>
                    {loginMutation.isPending ? "Connexion..." : "Se connecter"}
                  </Button>
                </form>
              </Form>
              <div className="mt-6 p-4 bg-muted/40 rounded-xl border border-border/60">
                <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Comptes demo</p>
                {[
                  { label: "Admin", email: "admin@insurancecore.cm", password: "Admin@2026" },
                  { label: "Demo", email: "demo@insurancecore.cm", password: "Demo@2026" },
                ].map((acc) => (
                  <button key={acc.email} type="button"
                    onClick={() => { form.setValue("email", acc.email); form.setValue("password", acc.password); }}
                    className="w-full text-left text-xs bg-background rounded-lg p-2.5 border border-border hover:border-primary/40 hover:bg-primary/5 transition-all flex justify-between mb-2 last:mb-0"
                  >
                    <span className="font-medium">{acc.label}</span>
                    <span className="text-muted-foreground">{acc.email}</span>
                  </button>
                ))}
              </div>
            </CardContent>
            <CardFooter className="flex justify-center border-t bg-muted/20 p-4">
              <p className="text-sm text-muted-foreground">
                Pas encore de compte ?{" "}
                <Link href="/inscription" className="text-primary font-medium hover:underline">S'inscrire</Link>
              </p>
            </CardFooter>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
