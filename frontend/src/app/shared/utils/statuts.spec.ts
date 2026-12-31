import { TestBed } from '@angular/core/testing';
import { LangueService } from '../../core/i18n/langue.service';
import {
  ETAT_EXEMPLAIRE,
  STATUT_COMMANDE,
  STATUT_EXEMPLAIRE,
  STATUT_PANIER,
  STATUT_RESERVATION,
  TRANSITIONS_COMMANDE,
  TRANSITIONS_RESERVATION,
} from './statuts';

const TONS = ['success', 'info', 'warning', 'danger', 'neutral', 'primary'];

describe('statuts', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  it.each([
    ['STATUT_EXEMPLAIRE', STATUT_EXEMPLAIRE],
    ['ETAT_EXEMPLAIRE', ETAT_EXEMPLAIRE],
    ['STATUT_RESERVATION', STATUT_RESERVATION],
    ['STATUT_COMMANDE', STATUT_COMMANDE],
    ['STATUT_PANIER', STATUT_PANIER],
  ])('%s : chaque statut a un libellé, un ton connu et une icône', (_nom, table) => {
    for (const info of Object.values(table)) {
      expect(info.libelle).not.toBe('');
      expect(TONS).toContain(info.ton);
      expect(info.icone).not.toBe('');
    }
  });

  it('donne les libellés français attendus', () => {
    expect(STATUT_EXEMPLAIRE.disponible.libelle).toBe('Disponible');
    expect(STATUT_EXEMPLAIRE.emprunte.libelle).toBe('Emprunté');
    expect(ETAT_EXEMPLAIRE.abime.libelle).toBe('Abîmé');
    expect(STATUT_RESERVATION.prete.libelle).toBe('Prête à retirer');
    expect(STATUT_COMMANDE.livree.libelle).toBe('Livrée');
  });

  it('traduit les libellés au changement de langue (getter recalculé)', () => {
    expect(STATUT_EXEMPLAIRE.disponible.libelle).toBe('Disponible');
    TestBed.inject(LangueService).choisir('ar');
    expect(STATUT_EXEMPLAIRE.disponible.libelle).toBe('متوفر');
    TestBed.inject(LangueService).choisir('fr');
    expect(STATUT_EXEMPLAIRE.disponible.libelle).toBe('Disponible');
  });

  describe('transitions (miroir des règles du backend)', () => {
    it('réservation : en_attente → prête/annulée, prête → honorée/annulée', () => {
      expect(TRANSITIONS_RESERVATION.en_attente).toEqual(['prete', 'annulee']);
      expect(TRANSITIONS_RESERVATION.prete).toEqual(['honoree', 'annulee']);
    });

    it('commande : payée → expédiée/annulée, expédiée → livrée seulement', () => {
      expect(TRANSITIONS_COMMANDE.en_attente).toEqual(['payee', 'annulee']);
      expect(TRANSITIONS_COMMANDE.payee).toEqual(['expediee', 'annulee']);
      expect(TRANSITIONS_COMMANDE.expediee).toEqual(['livree']);
    });

    it('les statuts finaux n’ont plus de transition', () => {
      expect(TRANSITIONS_RESERVATION.annulee).toEqual([]);
      expect(TRANSITIONS_RESERVATION.honoree).toEqual([]);
      expect(TRANSITIONS_COMMANDE.livree).toEqual([]);
      expect(TRANSITIONS_COMMANDE.annulee).toEqual([]);
    });

    it('toutes les cibles de transition sont des statuts existants', () => {
      for (const cibles of Object.values(TRANSITIONS_RESERVATION)) {
        for (const c of cibles) expect(Object.keys(STATUT_RESERVATION)).toContain(c);
      }
      for (const cibles of Object.values(TRANSITIONS_COMMANDE)) {
        for (const c of cibles) expect(Object.keys(STATUT_COMMANDE)).toContain(c);
      }
    });
  });
});
