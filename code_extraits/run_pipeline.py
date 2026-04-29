"""Script de démonstration — pipeline pré-décision FaaS Capital."""
import datetime
import uuid

from src.faas.agents.pipeline import run_predecision_pipeline
from src.faas.agents.schemas import (
    ClientSnapshot,
    ContexteSnapshot,
    FactureSnapshot,
    FraudeInput,
    HistoriqueSnapshot,
    TicketSnapshot,
)

fraude_input = FraudeInput(
    client=ClientSnapshot(
        client_id=uuid.uuid4(),
        nom_entreprise="Entreprise Test SA",
        rccm="SN-DKR-2022-B-12345",
        ca_annuel_fcfa=50_000_000,
        secteur="commerce",
        pays="SN",
        anciennete_rccm_mois=24,
    ),
    ticket=TicketSnapshot(
        ticket_id=uuid.uuid4(),
        objet="Facture fourniture matériel",
        factures=[
            FactureSnapshot(
                numero_facture="FAC-001",
                montant_fcfa=5_000_000,
                echeance_jours=60,
                debiteur_nom="Client Débiteur SAS",
                debiteur_pays="SN",
                date_emission=datetime.date.today(),
            )
        ],
        montant_total_fcfa=5_000_000,
    ),
    historique=HistoriqueSnapshot(tickets_90j=2, montants_90j_fcfa=8_000_000),
)

contexte = ContexteSnapshot(
    encours_actuel_fcfa=10_000_000,
    plafond_convention_fcfa=30_000_000,
    historique=fraude_input.historique,
)

print("Lancement du pipeline Fraude → Analyste...")
result = run_predecision_pipeline(fraude_input, contexte)

print(f"\n{'='*40}")
print(f"Verdict  : {result.verdict}")
print(f"Motif    : {result.motif}")
print(f"Fraude   : {result.avis_fraude.niveau_risque} (confiance {result.avis_fraude.confiance:.0%})")
if result.commission_estimee_fcfa:
    print(f"Commission: {result.commission_estimee_fcfa:,} FCFA")
print(f"{'='*40}")
