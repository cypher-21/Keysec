import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Recipe Builder - Data Transformation Pipeline",
    description: "Build powerful multi-step data transformation pipelines. Chain encoding, decoding, hashing, and cipher operations together. Features auto-bake mode, recipe sharing, and export to JSON.",
    keywords: [
        "recipe builder", "data transformation pipeline", "chain operations",
        "multi-step encoding", "multi-step decoding", "batch processing",
        "data workflow", "transformation chain", "auto bake",
        "keysec recipes", "cryptography pipeline", "encoding pipeline"
    ],
    alternates: {
        canonical: "https://keysec.in/recipes",
    },
    openGraph: {
        title: "KeySec Recipe Builder - Chain Tools Together",
        description: "Build multi-step data transformation pipelines by chaining encoding, decoding, and cryptography tools.",
        type: "website",
        siteName: "KeySec",
    },
};

export default function RecipesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return children;
}
