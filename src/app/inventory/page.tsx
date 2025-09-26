"use client";
import { useState } from "react";

export default function InventoryPage() {
  const [newItem, setNewItem] = useState({
    name: "",
    unit: "g",
    quantity: "",
    productId: ""
  });

  const addInventoryItem = async () => {
    if (!newItem.name || !newItem.quantity) return;
    
    try {
      const res = await fetch('/api/inventory/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user',
          name: newItem.name,
          unit: newItem.unit,
          onHandQty: parseFloat(newItem.quantity),
          productId: newItem.productId || null
        })
      });
      
      if (res.ok) {
        alert('Article ajouté à l\'inventaire !');
        setNewItem({ name: "", unit: "g", quantity: "", productId: "" });
        // TODO: rafraîchir la liste
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Inventaire</h1>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Ajouter un article</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Nom de l'ingrédient</label>
            <input
              type="text"
              value={newItem.name}
              onChange={(e) => setNewItem({...newItem, name: e.target.value})}
              placeholder="ex: Oignons, Huile d'olive..."
              className="w-full border px-3 py-2 rounded"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Unité</label>
            <select
              value={newItem.unit}
              onChange={(e) => setNewItem({...newItem, unit: e.target.value})}
              className="w-full border px-3 py-2 rounded"
            >
              <option value="g">Grammes (g)</option>
              <option value="ml">Millilitres (ml)</option>
              <option value="pcs">Pièces (pcs)</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Quantité en stock</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={newItem.quantity}
              onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
              placeholder="ex: 500"
              className="w-full border px-3 py-2 rounded"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Produit associé (optionnel)</label>
            <input
              type="text"
              value={newItem.productId}
              onChange={(e) => setNewItem({...newItem, productId: e.target.value})}
              placeholder="ID du produit si applicable"
              className="w-full border px-3 py-2 rounded"
            />
          </div>
        </div>
        
        <button
          onClick={addInventoryItem}
          disabled={!newItem.name || !newItem.quantity}
          className="mt-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
        >
          Ajouter à l'inventaire
        </button>
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Stock actuel</h2>
        <p className="text-gray-500">Liste des articles en stock...</p>
        {/* TODO: Afficher la liste des articles en stock */}
      </div>
    </div>
  );
}

