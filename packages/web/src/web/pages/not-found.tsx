import { Link } from "wouter";
import { Compass } from "lucide-react";
import { Layout } from "../components/layout";

export default function NotFound() {
  return (
    <Layout>
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-28 text-center">
        <Compass className="size-12 text-clay" />
        <h1 className="mt-4 font-display text-4xl font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-mutedwarm">The page you're looking for doesn't exist or has moved.</p>
        <Link to="/" className="mt-6 rounded-full bg-clay px-6 py-3 text-sm font-semibold text-primary-foreground">
          Back home
        </Link>
      </div>
    </Layout>
  );
}
