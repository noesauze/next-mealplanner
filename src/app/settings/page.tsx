"use client";
import { useState } from "react";

export default function SettingsPage() {
  const [preferences, setPreferences] = useState({
    diet: "OMNIVORE",
    budgetCentsPerPortion: "",
    excludedIngredients: "",
    favoriteStores: ""
  });

  const savePreferences = async () => {
    try {
      const res = await fetch('/api/preferences/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user',
          diet: preferences.diet,
          budgetCentsPerPortion: preferences.budgetCentsPerPortion ? parseInt(preferences.budgetCentsPerPortion) : null,
          excludedIngredients: preferences.excludedIngredients.split(',').map(s => s.trim()).filter(Boolean),
          favoriteStores: preferences.favoriteStores.split(',').map(s => s.trim()).filter(Boolean)
        })
      });
      
      if (res.ok) {
        alert('Préférences sauvegardées !');
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Préférences</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Profil alimentaire</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Régime alimentaire</label>
            <select
              value={preferences.diet}
              onChange={(e) => setPreferences({...preferences, diet: e.target.value})}
              className="w-full border px-3 py-2 rounded"
            >
              <option value="OMNIVORE">Omnivore</option>
              <option value="VEGETARIAN">Végétarien</option>
              <option value="VEGAN">Végan</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Budget par portion (en centimes)</label>
            <input
              type="number"
              min="0"
              value={preferences.budgetCentsPerPortion}
              onChange={(e) => setPreferences({...preferences, budgetCentsPerPortion: e.target.value})}
              placeholder="ex: 150 pour 1.50€"
              className="w-full border px-3 py-2 rounded"
            />
            <p className="text-sm text-gray-500 mt-1">Laissez vide pour aucun budget</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Ingrédients exclus</label>
            <input
              type="text"
              value={preferences.excludedIngredients}
              onChange={(e) => setPreferences({...preferences, excludedIngredients: e.target.value})}
              placeholder="ex: gluten, lactose, noix (séparés par des virgules)"
              className="w-full border px-3 py-2 rounded"
            />
          </div>
        </div>
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Magasins favoris</h2>
        
        <div>
          <label className="block text-sm font-medium mb-2">Ordre de préférence des magasins</label>
          <input
            type="text"
            value={preferences.favoriteStores}
            onChange={(e) => setPreferences({...preferences, favoriteStores: e.target.value})}
            placeholder="ex: Carrefour, Monoprix, Lidl (séparés par des virgules)"
            className="w-full border px-3 py-2 rounded"
          />
          <p className="text-sm text-gray-500 mt-1">Le premier sera utilisé par défaut pour le calcul du panier</p>
        </div>
      </div>
      
      <div className="flex justify-end">
        <button
          onClick={savePreferences}
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
        >
          Sauvegarder les préférences
        </button>
      </div>
    </div>
  );
}

