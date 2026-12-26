import { traduire, traduireAvec } from '../../../core/i18n/langue.service';
import { nomComplet } from '../../../shared/pipes/nom-complet.pipe';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { LangueService } from '../../../core/i18n/langue.service';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, filter, map, switchMap } from 'rxjs';
import { Role, Utilisateur, UtilisateurCree, UtilisateurFiltres } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { UtilisateurDialog, UtilisateurDialogData } from './utilisateur-dialog';

type FiltreActif = 'tous' | 'actifs' | 'inactifs';
const TAILLE_PAGE = 10;

/** Admin · Utilisateurs : liste filtrée, création, modification, activation / désactivation. */
@Component({
  selector: 'app-utilisateurs-page',
  imports: [NomCompletPipe, 
    ReactiveFormsModule,
    DateLanguePipe,
    MatTableModule,
    TypedCellDef,
    MatPaginator,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatSelect,
    MatOption,
    MatButtonToggleGroup,
    MatButtonToggle,
    MatButton,
    MatIconButton,
    MatIcon,
    MatTooltip,
    Avatar,
    StatusBadge,
    EmptyState,
    ListSkeleton,
  ],
  templateUrl: './utilisateurs-page.html',
  styleUrl: './utilisateurs-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UtilisateursPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(UtilisateurService);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  /** Pour empêcher l'admin connecté de se désactiver lui-même. */
  protected readonly moi = inject(AuthService).utilisateur;

  protected readonly colonnes = [
    'personne',
    'role',
    'telephone',
    'inscription',
    'statut',
    'actions',
  ];

  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly role = signal<Role | null>(null);
  protected readonly actif = signal<FiltreActif>('tous');
  protected readonly page = signal(1);
  /** id de la ligne en cours d'activation / désactivation. */
  protected readonly ligneEnCours = signal<number | null>(null);

  private readonly requete = computed<UtilisateurFiltres>(() => ({
    q: this.q() || undefined,
    role: this.role() ?? undefined,
    actif: this.actif() === 'tous' ? undefined : this.actif() === 'actifs',
    page: this.page(),
    size: TAILLE_PAGE,
  }));

  protected readonly resultats = rxResource({
    params: () => this.requete(),
    stream: ({ params }) => this.service.list(params),
  });

  constructor() {
    this.recherche.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.page.set(1));
  }

  protected filtrerRole(role: Role | null): void {
    this.role.set(role);
    this.page.set(1);
  }

  protected filtrerActif(valeur: FiltreActif): void {
    this.actif.set(valeur);
    this.page.set(1);
  }

  protected changerPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
  }

  protected ouvrir(utilisateur?: Utilisateur): void {
    this.dialog
      .open<UtilisateurDialog, UtilisateurDialogData, UtilisateurCree>(UtilisateurDialog, {
        data: { utilisateur },
        width: '600px',
        maxWidth: 'calc(100vw - 32px)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((u) => {
        if (u.mot_de_passe_temporaire) {
          // Vrai backend : le mot de passe est généré par le serveur et affiché une seule fois.
          this.notifications.important(
            traduireAvec('Compte de {nom} créé. Mot de passe temporaire à lui communiquer : {mdp}', { nom: nomComplet(u), mdp: u.mot_de_passe_temporaire }),
          );
        } else {
          this.notifications.succes(
            utilisateur
              ? traduireAvec('Compte de {prenom} {nom} modifié.', { prenom: u.prenom, nom: u.nom })
              : traduireAvec('Compte de {prenom} {nom} créé.', { prenom: u.prenom, nom: u.nom }),
          );
        }
        this.resultats.reload();
      });
  }

  /** Règle 11 : un compte n'est jamais supprimé, seulement désactivé. */
  protected basculer(u: Utilisateur): void {
    const desactiver = u.actif;
    this.confirm
      .confirmer({
        titre: desactiver ? traduire('Désactiver ce compte ?') : traduire('Réactiver ce compte ?'),
        message: desactiver
          ? traduireAvec('{nom} ne pourra plus se connecter ni emprunter. L’historique est conservé.', { nom: nomComplet(u) })
          : traduireAvec('{nom} pourra de nouveau se connecter et emprunter.', { nom: nomComplet(u) }),
        confirmer: desactiver ? traduire('Désactiver') : traduire('Réactiver'),
        danger: desactiver,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ligneEnCours.set(u.id_utilisateur);
          return desactiver
            ? this.service.desactiver(u.id_utilisateur)
            : this.service.activer(u.id_utilisateur);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (maj) => {
          this.ligneEnCours.set(null);
          this.notifications.succes(maj.actif ? traduire('Compte réactivé.') : traduire('Compte désactivé.'));
          this.resultats.reload();
        },
        error: () => this.ligneEnCours.set(null),
      });
  }
}
