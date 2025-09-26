"use client";
import { useState } from "react";

export default function PlannerPage() {
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0,10));
  const [selectedMeal, setSelectedMeal] = useState<string>("DINNER");
  const [selectedRecipe, setSelectedRecipe] = useState<string>("");
  const [portions, setPortions] = useState<number>(2);

  const addMeal = async () => {
    if (!selectedRecipe) return;
    
    try {
      const res = await fetch('/api/planner/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user',
          date: selectedDate,
          meal: selectedMeal,
          recipeId: selectedRecipe,
          portions: portions
        })
      });
      
      if (res.ok) {
        alert('Repas ajouté au planning !');
        // TODO: rafraîchir la liste des repas planifiés
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout du repas:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Planning des repas</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Ajouter un repas</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Repas</label>
            <select
              value={selectedMeal}
              onChange={(e) => setSelectedMeal(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            >
              <option value="BREAKFAST">Petit-déjeuner</option>
              <option value="LUNCH">Déjeuner</option>
              <option value="DINNER">Dîner</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Recette</label>
            <select
              value={selectedRecipe}
              onChange={(e) => setSelectedRecipe(e.target.value)}
              className="w-full border px-3 py-2 rounded"
            >
              <option value="">Sélectionner une recette</option>
              <option value="demo-recipe">Pasta al Pomodoro (démo)</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Portions</label>
            <input
              type="number"
              min="1"
              value={portions}
              onChange={(e) => setPortions(Number(e.target.value))}
              className="w-full border px-3 py-2 rounded"
            />
          </div>
        </div>
        
        <button
          onClick={addMeal}
          disabled={!selectedRecipe}
          className="mt-4 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          Ajouter au planning
        </button>
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Repas planifiés</h2>
        <p className="text-gray-500">Liste des repas planifiés à venir...</p>
        {/* TODO: Afficher la liste des repas planifiés */}
      </div>
    </div>
  );
}

