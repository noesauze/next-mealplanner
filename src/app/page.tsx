import Link from "next/link";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">HelloFresh Perso</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Gère tes recettes, planifie tes repas et calcule automatiquement tes courses 
          avec arrondi aux formats vendus et gestion des restes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link href="/recipes" className="block p-6 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
          <h2 className="text-xl font-semibold mb-2">📖 Recettes</h2>
          <p className="text-gray-600">Importe des recettes depuis des URLs, crée et gère ta collection personnelle.</p>
        </Link>

        <Link href="/planner" className="block p-6 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
          <h2 className="text-xl font-semibold mb-2">📅 Planning</h2>
          <p className="text-gray-600">Planifie tes repas par date et repas, ajuste les portions selon tes besoins.</p>
        </Link>

        <Link href="/basket" className="block p-6 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
          <h2 className="text-xl font-semibold mb-2">🛒 Panier</h2>
          <p className="text-gray-600">Calcule automatiquement tes courses avec arrondi aux packs et estimation des coûts.</p>
        </Link>

        <Link href="/inventory" className="block p-6 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
          <h2 className="text-xl font-semibold mb-2">📦 Inventaire</h2>
          <p className="text-gray-600">Gère ton stock d'ingrédients pour optimiser tes achats et éviter le gaspillage.</p>
        </Link>

        <Link href="/settings" className="block p-6 bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
          <h2 className="text-xl font-semibold mb-2">⚙️ Préférences</h2>
          <p className="text-gray-600">Configure ton régime alimentaire, budget et magasins favoris.</p>
        </Link>
      </div>

      <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">🚀 Commencer</h3>
        <p className="text-blue-800 mb-4">
          Pour commencer, importe ta première recette ou configure tes préférences.
        </p>
        <div className="flex gap-3">
          <Link href="/recipes" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Importer une recette
          </Link>
          <Link href="/settings" className="bg-blue-100 text-blue-700 px-4 py-2 rounded hover:bg-blue-200">
            Configurer les préférences
          </Link>
        </div>
      </div>
    </div>
  );
}
