import { supabase } from './supabase.js';

// ==========================================
// 1. AUTENTICAÇÃO E DADOS DO MEMBRO
// ==========================================

document.documentElement.style.visibility = 'hidden';

const { data: { session }, error: sessionError } =
  await supabase.auth.getSession();

if (sessionError || !session) {
  window.location.replace('login.html');
  throw new Error('Membro não autenticado.');
}

const { data: { user }, error: userError } =
  await supabase.auth.getUser();

if (userError || !user) {
  window.location.replace('login.html');
  throw new Error('Não foi possível identificar o membro.');
}

document.documentElement.style.visibility = 'visible';

const ADMIN_ID = 'aae39bd5-700b-470b-bb1f-0315834e3f3d';
const isAdmin = user.id === ADMIN_ID;

let memberName = user.user_metadata?.full_name ||
  user.email?.split('@')[0] || 'Membro';

let memberProfile = null;

function gerarIniciais(nome) {
  return (nome || 'Membro')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(parte => parte[0])
    .join('')
    .toUpperCase();
}

function formatarData(data) {
  if (!data) return '';

  return new Date(data).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

const { data: profile, error: profileError } = await supabase
  .from('profiles')
  .select('full_name, username, member_number, status, created_at')
  .eq('id', user.id)
  .single();

if (profileError) {
  console.error('Erro ao buscar perfil:', profileError);
}

memberProfile = profile;
memberName = profile?.full_name || memberName;

// ==========================================
// 2. DADOS AUTOMÁTICOS DA CARTEIRINHA
// ==========================================

function preencherCarteirinha(profile) {
  if (!profile) return;

  const numero = profile.member_number != null
    ? `#${String(profile.member_number).padStart(4, '0')}`
    : 'PENDENTE';

  const statusAtivo = profile.status === 'active';
  const status = statusAtivo ? 'ATIVO' : 'INATIVO';

  const dataEntrada = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      })
    : 'Não informado';

  const dataCurta = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString('pt-BR', {
        month: 'short',
        year: 'numeric'
      }).replace('.', '').toUpperCase()
    : '---';

  const nome = (profile.full_name || memberName).toUpperCase();

  document.getElementById('cardMemberName').textContent = nome;
  document.getElementById('cardMemberNumber').textContent = numero;
  document.getElementById('cardMemberStatus').textContent = status;
  document.getElementById('cardMemberDate').textContent = dataCurta;

  document.getElementById('detailMemberNumber').textContent = numero;
  document.getElementById('detailMemberStatus').textContent =
    `● ${status}`;
  document.getElementById('detailMemberDate').textContent = dataEntrada;
}

preencherCarteirinha(profile);

// ==========================================
// 3. PREENCHER DADOS DO MEMBRO
// ==========================================

const nomeElemento = document.getElementById('memberName');
const avatarElemento = document.getElementById('memberAvatar');

if (nomeElemento) nomeElemento.textContent = memberName;
if (avatarElemento) avatarElemento.textContent = gerarIniciais(memberName);

const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileFullName = document.getElementById('profileFullName');
const profileEmail = document.getElementById('profileEmail');
const profileCreatedAt = document.getElementById('profileCreatedAt');

if (profileAvatar) profileAvatar.textContent = gerarIniciais(memberName);
if (profileName) profileName.textContent = memberName;
if (profileFullName) profileFullName.textContent = memberName;
if (profileEmail) profileEmail.textContent = user.email || 'Não informado';

if (profileCreatedAt) {
  profileCreatedAt.textContent = formatarData(profile?.created_at);
}

const editFullName = document.getElementById('editFullName');
const editUsername = document.getElementById('editUsername');

if (editFullName) editFullName.value = profile?.full_name || '';
if (editUsername) editUsername.value = profile?.username || '';

// ==========================================
// 4. MENSAGENS DE AVISO
// ==========================================

let toastTimer;

function toast(message) {
  const element = document.getElementById('toast');
  if (!element) return;

  element.textContent = message;
  element.classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    element.classList.remove('show');
  }, 2500);
}

// ==========================================
// 5. EDITAR PERFIL
// ==========================================

const profileForm = document.getElementById('profileForm');
const profileMessage = document.getElementById('profileMessage');

profileForm?.addEventListener('submit', async event => {
  event.preventDefault();

  const novoNome = editFullName.value.trim();
  const novoUsername = editUsername.value.trim();

  if (!novoNome) {
    profileMessage.textContent = 'Digite seu nome completo.';
    return;
  }

  profileMessage.textContent = 'Salvando...';

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: novoNome,
      username: novoUsername || null
    })
    .eq('id', user.id);

  if (error) {
    console.error('Erro ao atualizar perfil:', error);

    profileMessage.textContent =
      'Não foi possível salvar. Verifique os dados e tente novamente.';

    return;
  }

  memberName = novoNome;

  if (nomeElemento) nomeElemento.textContent = novoNome;
  if (profileName) profileName.textContent = novoNome;
  if (profileFullName) profileFullName.textContent = novoNome;

  const iniciais = gerarIniciais(novoNome);

  if (avatarElemento) avatarElemento.textContent = iniciais;
  if (profileAvatar) profileAvatar.textContent = iniciais;

  profileMessage.textContent = 'Perfil atualizado com sucesso!';
  toast('Seus dados foram atualizados!');
});

// ==========================================
// 6. SAIR DA CONTA
// ==========================================

document.getElementById('logoutButton')?.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    toast('Não foi possível sair. Tente novamente.');
    return;
  }

  window.location.replace('login.html');
});

// ==========================================
// 7. NAVEGAÇÃO DO SITE
// ==========================================

const navItems = document.querySelectorAll('.nav-item');
const pages = document.querySelectorAll('.page');
const breadcrumb = document.getElementById('breadcrumbTitle');
const sidebar = document.getElementById('sidebar');
const brand = document.querySelector('.brand');

const titles = {
  home: 'VISÃO GERAL',
  community: 'COMUNIDADE',
  challenges: 'DESAFIOS',
  training: 'TREINAMENTO',
  benefits: 'BENEFÍCIOS',
  card: 'MINHA CARTEIRINHA',
  profile: 'MEU PERFIL',
  ranking: 'RANKING'
};

function showPage(name) {
  const targetPage = document.getElementById(`page-${name}`);
  if (!targetPage) return;

  pages.forEach(page => {
    page.classList.toggle('active', page === targetPage);
  });

  navItems.forEach(item => {
    const active = item.dataset.page === name;

    item.classList.toggle('active', active);

    if (active) {
      item.setAttribute('aria-current', 'page');
    } else {
      item.removeAttribute('aria-current');
    }
  });

  if (breadcrumb) {
    breadcrumb.textContent = titles[name] || 'VISÃO GERAL';
  }

  sidebar?.classList.remove('open');

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'community') {
    carregarPublicacoes();
  }

  if (name === 'challenges') {
    carregarDesafios();
  }

  if (name === 'profile') {
    carregarMeuProgresso();
  }
}

navItems.forEach(item => {
  item.addEventListener('click', () => showPage(item.dataset.page));
});

document.querySelectorAll('[data-go]').forEach(button => {
  button.addEventListener('click', () => showPage(button.dataset.go));
});

brand?.addEventListener('click', event => {
  event.preventDefault();
  showPage('home');
});

const mobileMenu = document.getElementById('mobileMenu');

mobileMenu?.addEventListener('click', () => {
  const isOpen = sidebar?.classList.toggle('open') || false;
  mobileMenu.setAttribute('aria-expanded', String(isOpen));
});

// ==========================================
// 8. MODAL DE PUBLICAÇÃO
// ==========================================

const modal = document.getElementById('postModal');
const postText = document.getElementById('postText');

function openModal() {
  if (!isAdmin) {
    toast('Somente a equipe pode publicar.');
    return;
  }

  modal?.classList.add('open');
  postText?.focus();
}

function closeModal() {
  modal?.classList.remove('open');
}

document.getElementById('newPost')?.addEventListener('click', openModal);
document.getElementById('composerButton')?.addEventListener('click', openModal);
document.getElementById('closeModal')?.addEventListener('click', closeModal);

modal?.addEventListener('click', event => {
  if (event.target === modal) closeModal();
});

if (!isAdmin) {
  const newPostButton = document.getElementById('newPost');
  const composer = document.querySelector('.composer');

  if (newPostButton) newPostButton.hidden = true;
  if (composer) composer.hidden = true;
}

// ==========================================
// 9. PUBLICAÇÕES REAIS DO SUPABASE
// ==========================================

const communityFeed = document.getElementById('communityFeed');

function criarElemento(tag, className, texto) {
  const elemento = document.createElement(tag);

  if (className) elemento.className = className;
  if (texto !== undefined) elemento.textContent = texto;

  return elemento;
}

function criarBotao(className, texto) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = texto;

  return button;
}

async function carregarPublicacoes() {
  if (!communityFeed) return;

  const composer = communityFeed.querySelector('.composer');

  communityFeed.querySelectorAll('.post-card').forEach(post => post.remove());

  const loading = criarElemento(
    'p',
    'muted',
    'Carregando publicações...'
  );

  loading.classList.add('community-loading');

  if (composer) {
    composer.insertAdjacentElement('afterend', loading);
  } else {
    communityFeed.appendChild(loading);
  }

  const { data: posts, error } = await supabase
    .from('posts')
    .select('id, author_id, content, image_url, created_at')
    .order('created_at', { ascending: false });

  loading.remove();

  if (error) {
    console.error('Erro ao carregar publicações:', error);
    toast('Não foi possível carregar as publicações.');
    return;
  }

  if (!posts || posts.length === 0) {
    const empty = criarElemento(
      'p',
      'muted community-empty',
      'Ainda não há publicações. Em breve teremos novidades por aqui!'
    );

    if (composer) {
      composer.insertAdjacentElement('afterend', empty);
    } else {
      communityFeed.appendChild(empty);
    }

    return;
  }

  const postIds = posts.map(post => post.id);
  const authorIds = [...new Set(posts.map(post => post.author_id))];

  const [
    { data: profiles, error: profilesError },
    { data: likes, error: likesError },
    { data: comments, error: commentsError }
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, username')
      .in('id', authorIds),

    supabase
      .from('likes')
      .select('post_id, user_id')
      .in('post_id', postIds),

    supabase
      .from('comments')
      .select('id, post_id, user_id, content, created_at')
      .in('post_id', postIds)
      .order('created_at', { ascending: true })
  ]);

  if (profilesError) console.error('Erro ao buscar autores:', profilesError);
  if (likesError) console.error('Erro ao buscar curtidas:', likesError);
  if (commentsError) console.error('Erro ao buscar comentários:', commentsError);

  const profileMap = new Map((profiles || []).map(item => [item.id, item]));
  const commentsList = comments || [];
  const likesList = likes || [];

  const commentAuthorIds = [
    ...new Set(commentsList.map(comment => comment.user_id))
  ];

  let commentProfiles = [];

  if (commentAuthorIds.length) {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, username')
      .in('id', commentAuthorIds);

    commentProfiles = data || [];
  }

  const commentProfileMap = new Map(
    commentProfiles.map(item => [item.id, item])
  );

  posts.forEach(post => {
    const author = profileMap.get(post.author_id);

    const postLikes = likesList.filter(
      like => like.post_id === post.id
    );

    const postComments = commentsList.filter(
      comment => comment.post_id === post.id
    );

    const card = criarElemento('article', 'post-card');
    card.dataset.postId = post.id;

    // Cabeçalho da publicação
    const head = criarElemento('div', 'post-head');

    const avatar = criarElemento(
      'div',
      'avatar',
      gerarIniciais(author?.full_name || 'Membro')
    );

    const authorBox = criarElemento('div', 'post-author');

    authorBox.appendChild(
      criarElemento('strong', '', author?.full_name || 'Membro IYFY')
    );

    const username = author?.username ? `@${author.username} · ` : '';

    authorBox.appendChild(
      criarElemento(
        'small',
        '',
        `${username}${formatarData(post.created_at)}`
      )
    );

    head.append(avatar, authorBox);

    if (post.author_id === ADMIN_ID) {
      head.appendChild(criarElemento('span', 'verified', '✓'));
    }

    card.appendChild(head);

    // Texto da publicação
    card.appendChild(criarElemento('p', 'post-text', post.content));

    // Imagem opcional
    if (post.image_url) {
      const visual = criarElemento('div', 'post-visual');

      const image = document.createElement('img');
      image.src = post.image_url;
      image.alt = 'Imagem da publicação';
      image.className = 'post-image';
      image.loading = 'lazy';

      visual.appendChild(image);
      card.appendChild(visual);
    }

    // Ações da publicação
    const actions = criarElemento('div', 'post-actions');

    const userLiked = postLikes.some(
      like => like.user_id === user.id
    );

    const likeButton = criarBotao(
      `like-button${userLiked ? ' liked' : ''}`,
      `♡ ${postLikes.length}`
    );

    likeButton.dataset.action = 'like';
    likeButton.dataset.postId = post.id;

    const commentButton = criarBotao(
      '',
      `▢ ${postComments.length} comentários`
    );

    commentButton.dataset.action = 'focus-comment';
    commentButton.dataset.postId = post.id;

    const shareButton = criarBotao(
      'share-button',
      '↗ Compartilhar'
    );

    shareButton.dataset.action = 'share';
    shareButton.dataset.postId = post.id;

    actions.append(likeButton, commentButton, shareButton);
    card.appendChild(actions);

    // Área de comentários
    const commentsArea = criarElemento('div', 'post-comments');
    commentsArea.dataset.commentsFor = post.id;

    const commentsListElement = criarElemento('div', 'comments-list');

    postComments.forEach(comment => {
      const commentAuthor = commentProfileMap.get(comment.user_id);

      const commentRow = criarElemento('div', 'comment-item');

      const commentAvatar = criarElemento(
        'div',
        'avatar comment-avatar',
        gerarIniciais(commentAuthor?.full_name || 'Membro')
      );

      const commentContent = criarElemento('div', 'comment-content');

      const commentName = criarElemento(
        'strong',
        '',
        commentAuthor?.full_name || 'Membro'
      );

      const commentText = criarElemento('p', '', comment.content);

      const commentDate = criarElemento(
        'small',
        '',
        formatarData(comment.created_at)
      );

      commentContent.append(commentName, commentText, commentDate);
      commentRow.append(commentAvatar, commentContent);

      // MENU DE MODERAÇÃO: SOMENTE ADMINISTRADOR
      if (isAdmin) {
        const adminMenu = document.createElement('details');
        adminMenu.className = 'comment-admin-menu';

        const menuTrigger = document.createElement('summary');
        menuTrigger.className = 'comment-admin-trigger';
        menuTrigger.textContent = '⋯';
        menuTrigger.setAttribute('aria-label', 'Opções do comentário');

        const deleteButton = criarBotao(
          'comment-delete-option',
          'Excluir comentário'
        );

        deleteButton.dataset.action = 'delete-comment';
        deleteButton.dataset.commentId = comment.id;
        deleteButton.dataset.postId = post.id;

        adminMenu.append(menuTrigger, deleteButton);
        commentRow.appendChild(adminMenu);
      }

      commentsListElement.appendChild(commentRow);
    });

    commentsArea.appendChild(commentsListElement);

    const commentForm = document.createElement('form');
    commentForm.className = 'comment-form';
    commentForm.dataset.postId = post.id;

    const commentInput = document.createElement('input');
    commentInput.type = 'text';
    commentInput.name = 'comment';
    commentInput.placeholder = 'Escreva um comentário...';
    commentInput.maxLength = 1000;
    commentInput.required = true;
    commentInput.setAttribute('aria-label', 'Escreva um comentário');

    const commentSubmit = document.createElement('button');
    commentSubmit.type = 'submit';
    commentSubmit.textContent = 'Comentar';

    commentForm.append(commentInput, commentSubmit);
    commentsArea.appendChild(commentForm);

    card.appendChild(commentsArea);

    if (composer) {
      composer.insertAdjacentElement('afterend', card);
    } else {
      communityFeed.appendChild(card);
    }
  });
}

// ==========================================
// 10. PUBLICAR NO BANCO DE DADOS
// ==========================================

document.getElementById('publishPost')?.addEventListener('click', async () => {
  if (!isAdmin) {
    toast('Somente a equipe pode publicar.');
    return;
  }

  const value = postText?.value.trim();

  if (!value) {
    postText?.focus();
    return;
  }

  const publishButton = document.getElementById('publishPost');

  publishButton.disabled = true;
  publishButton.textContent = 'Publicando...';

  const { error } = await supabase
    .from('posts')
    .insert({
      author_id: user.id,
      content: value,
      image_url: null
    });

  publishButton.disabled = false;
  publishButton.textContent = 'Publicar ↗';

  if (error) {
    console.error('Erro ao publicar:', error);
    toast('Não foi possível publicar. Tente novamente.');
    return;
  }

  postText.value = '';
  closeModal();

  showPage('community');

  await carregarPublicacoes();

  toast('Publicação feita com sucesso!');
});

// ==========================================
// 11. CURTIDAS, COMENTÁRIOS E MODERAÇÃO
// ==========================================

communityFeed?.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const action = button.dataset.action;
  const postId = button.dataset.postId;

  // EXCLUIR COMENTÁRIO — SOMENTE ADMINISTRADOR
  if (action === 'delete-comment') {
    if (!isAdmin) {
      toast('Você não tem permissão para isso.');
      return;
    }

    const commentId = button.dataset.commentId;

    if (!commentId) {
      toast('Não foi possível identificar o comentário.');
      return;
    }

    const confirmou = window.confirm(
      'Tem certeza de que deseja excluir este comentário? Esta ação não poderá ser desfeita.'
    );

    if (!confirmou) return;

    button.disabled = true;
    button.textContent = 'Excluindo...';

    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId);

    if (error) {
      console.error('Erro ao excluir comentário:', error);
      toast('Não foi possível excluir o comentário.');
      button.disabled = false;
      button.textContent = 'Excluir comentário';
      return;
    }

    toast('Comentário excluído com sucesso!');

    await carregarPublicacoes();
    return;
  }

  // CURTIR / REMOVER CURTIDA
  if (action === 'like') {
    if (button.disabled) return;

    button.disabled = true;

    const alreadyLiked = button.classList.contains('liked');

    if (alreadyLiked) {
      const { error } = await supabase
        .from('likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Erro ao remover curtida:', error);
        toast('Não foi possível remover a curtida.');
      }
    } else {
      const { error } = await supabase
        .from('likes')
        .insert({
          post_id: postId,
          user_id: user.id
        });

      if (error) {
        console.error('Erro ao curtir:', error);
        toast('Não foi possível registrar sua curtida.');
      }
    }

    button.disabled = false;

    await carregarPublicacoes();
  }

  // IR PARA O CAMPO DE COMENTÁRIO
  if (action === 'focus-comment') {
    const input = communityFeed.querySelector(
      `.comment-form[data-post-id="${postId}"] input`
    );

    input?.focus();
  }

  // COMPARTILHAR PUBLICAÇÃO
  if (action === 'share') {
    const shareUrl =
      `${window.location.origin}${window.location.pathname}?post=${postId}`;

    const shareData = {
      title: 'IYFY CLUB',
      text: 'Confira esta publicação da comunidade IYFY CLUB!',
      url: shareUrl
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast('Link da publicação copiado!');
      } else {
        window.prompt('Copie o link da publicação:', shareUrl);
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Erro ao compartilhar:', error);
        toast('Não foi possível compartilhar.');
      }
    }
  }
});

// Enviar comentários
communityFeed?.addEventListener('submit', async event => {
  const form = event.target.closest('.comment-form');
  if (!form) return;

  event.preventDefault();

  const input = form.querySelector('input[name="comment"]');
  const submitButton = form.querySelector('button');
  const content = input.value.trim();
  const postId = form.dataset.postId;

  if (!content) {
    input.focus();
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = 'Enviando...';

  const { error } = await supabase
    .from('comments')
    .insert({
      post_id: postId,
      user_id: user.id,
      content
    });

  submitButton.disabled = false;
  submitButton.textContent = 'Comentar';

  if (error) {
    console.error('Erro ao comentar:', error);
    toast('Não foi possível enviar seu comentário.');
    return;
  }

  await carregarPublicacoes();

  toast('Comentário enviado!');
});

// ==========================================
// 12. CUPONS
// ==========================================

document.addEventListener('click', event => {
  const copy = event.target.closest('.copy-code');

  if (!copy) return;

  const code = copy.dataset.code;

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(code)
      .then(() => toast(`Cupom ${code} copiado!`))
      .catch(() => toast('Não foi possível copiar o cupom.'));
  } else {
    window.prompt('Copie seu cupom:', code);
  }
});

// ==========================================
// 13. CARTEIRINHA
// ==========================================

document.getElementById('downloadCard')?.addEventListener('click', () => {
  document.title = 'Carteirinha IYFY CLUB';
  window.print();
});

// ==========================================
// 14. DESAFIOS — THE LAST 100K
// ==========================================

const CHALLENGE_KEY = 'the-last-100k';
const CHALLENGE_TARGET = 100;

const myChallengesSection =
  document.getElementById('myChallengesSection');

const myChallengesList =
  document.getElementById('myChallengesList');

const profileChallengeSection =
  document.getElementById('profileChallengeSection');

const profileChallengeProgress =
  document.getElementById('profileChallengeProgress');

const challengeAdminPanel =
  document.getElementById('challengeAdminPanel');

const adminAthleteSelect =
  document.getElementById('adminAthleteSelect');

const adminParticipantSelect =
  document.getElementById('adminParticipantSelect');

const adminKmInput =
  document.getElementById('adminKmInput');

const adminSourceSelect =
  document.getElementById('adminSourceSelect');

const adminKmNote =
  document.getElementById('adminKmNote');

const challengeAdminMessage =
  document.getElementById('challengeAdminMessage');

function criarOpcao(texto, valor = '') {
  const option = document.createElement('option');

  option.value = valor;
  option.textContent = texto;

  return option;
}

function formatarKm(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// ==========================================
// 15. MONTAR CARTÃO DE PROGRESSO
// ==========================================

function montarCartaoProgresso(participante, historico) {
  const total = Number(participante.total_km || 0);

  const restante = Math.max(CHALLENGE_TARGET - total, 0);

  const percentual = Math.min(
    (total / CHALLENGE_TARGET) * 100,
    100
  );

  const concluido =
    participante.status === 'completed' ||
    total >= CHALLENGE_TARGET;

  const card = criarElemento('article', 'challenge-card');

  card.appendChild(
    criarElemento(
      'span',
      'tag-upcoming',
      concluido ? 'CONCLUÍDO' : 'EM ANDAMENTO'
    )
  );

  card.appendChild(
    criarElemento('h3', '', 'THE LAST 100K')
  );

  card.appendChild(
    criarElemento(
      'p',
      '',
      `${formatarKm(total)} km de ${CHALLENGE_TARGET} km realizados`
    )
  );

  const barra = criarElemento('div', 'progress');

  const preenchimento = document.createElement('i');
  preenchimento.style.width = `${percentual}%`;

  barra.appendChild(preenchimento);
  card.appendChild(barra);

  card.appendChild(
    criarElemento(
      'p',
      'muted',
      `${percentual.toLocaleString('pt-BR', {
        maximumFractionDigits: 1
      })}% concluído`
    )
  );

  card.appendChild(
    criarElemento(
      'strong',
      '',
      concluido
        ? 'Parabéns! Você completou o desafio!'
        : `Faltam ${formatarKm(restante)} km para completar.`
    )
  );

  card.appendChild(
    criarElemento('h4', '', 'Histórico de atividades')
  );

  if (!historico.length) {
    card.appendChild(
      criarElemento(
        'p',
        'muted',
        'Nenhuma atividade registrada ainda.'
      )
    );
  } else {
    const lista = document.createElement('ul');
    lista.className = 'challenge-history';

    historico.forEach(item => {
      const linha = document.createElement('li');

      const distancia = criarElemento(
        'strong',
        '',
        `+${formatarKm(item.km_added)} km`
      );

      const origem = criarElemento(
        'span',
        '',
        ` · ${item.source || 'Não informado'}`
      );

      const data = criarElemento(
        'small',
        '',
        ` — ${formatarData(item.created_at)}`
      );

      linha.append(distancia, origem, data);

      if (item.note) {
        linha.appendChild(
          criarElemento('p', 'muted', item.note)
        );
      }

      lista.appendChild(linha);
    });

    card.appendChild(lista);
  }

  return card;
}

// ==========================================
// 16. CARREGAR PROGRESSO DO MEMBRO
// ==========================================

async function carregarMeuProgresso() {
  if (myChallengesList) {
    myChallengesList.replaceChildren();
  }

  if (profileChallengeProgress) {
    profileChallengeProgress.replaceChildren();
  }

  const { data: participantes, error } = await supabase
    .from('challenge_participants')
    .select('id, challenge_key, total_km, status, authorized_at')
    .eq('user_id', user.id)
    .eq('challenge_key', CHALLENGE_KEY);

  if (error) {
    console.error('Erro ao carregar progresso:', error);

    if (myChallengesSection) {
      myChallengesSection.hidden = true;
    }

    if (profileChallengeSection) {
      profileChallengeSection.hidden = true;
    }

    return;
  }

  if (!participantes || participantes.length === 0) {
    if (myChallengesSection) {
      myChallengesSection.hidden = true;
    }

    if (profileChallengeSection) {
      profileChallengeSection.hidden = true;
    }

    return;
  }

  const ids = participantes.map(item => item.id);

  const { data: historico, error: historyError } = await supabase
    .from('challenge_progress_logs')
    .select('id, participant_id, km_added, source, note, created_at')
    .in('participant_id', ids)
    .order('created_at', { ascending: false });

  if (historyError) {
    console.error('Erro ao carregar histórico:', historyError);
  }

  const registros = historico || [];

  participantes.forEach(participante => {
    const atividades = registros.filter(
      item => item.participant_id === participante.id
    );

    if (myChallengesList) {
      myChallengesList.appendChild(
        montarCartaoProgresso(participante, atividades)
      );
    }

    if (profileChallengeProgress) {
      profileChallengeProgress.appendChild(
        montarCartaoProgresso(participante, atividades)
      );
    }
  });

  if (myChallengesSection) {
    myChallengesSection.hidden = false;
  }

  if (profileChallengeSection) {
    profileChallengeSection.hidden = false;
  }
}

// ==========================================
// 17. PAINEL ADMINISTRATIVO DOS DESAFIOS
// ==========================================

async function carregarPainelAdmin() {
  if (!isAdmin || !challengeAdminPanel) return;

  challengeAdminPanel.hidden = false;

  if (adminAthleteSelect) {
    adminAthleteSelect.replaceChildren(
      criarOpcao('Carregando atletas...')
    );
  }

  const [
    { data: profiles, error: profilesError },
    { data: participantes, error: participantsError }
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, username')
      .order('full_name'),

    supabase
      .from('challenge_participants')
      .select('id, user_id, total_km, status, authorized_at')
      .eq('challenge_key', CHALLENGE_KEY)
      .order('authorized_at', { ascending: false })
  ]);

  if (profilesError) {
    console.error('Erro ao carregar atletas:', profilesError);
    toast('Não foi possível carregar os atletas.');
    return;
  }

  if (participantsError) {
    console.error('Erro ao carregar participantes:', participantsError);
    toast('Não foi possível carregar os participantes.');
    return;
  }

  const listaPerfis = profiles || [];
  const listaParticipantes = participantes || [];

  const perfilMap = new Map(
    listaPerfis.map(item => [item.id, item])
  );

  if (adminAthleteSelect) {
    adminAthleteSelect.replaceChildren(
      criarOpcao('Selecione um atleta')
    );

    listaPerfis.forEach(atleta => {
      const nome =
        atleta.full_name || atleta.username || 'Membro';

      adminAthleteSelect.appendChild(
        criarOpcao(nome, atleta.id)
      );
    });
  }

  if (adminParticipantSelect) {
    adminParticipantSelect.replaceChildren(
      criarOpcao('Selecione um participante')
    );

    listaParticipantes.forEach(participante => {
      const atleta = perfilMap.get(participante.user_id);

      const nome =
        atleta?.full_name || atleta?.username || 'Membro';

      const km = formatarKm(participante.total_km);

      adminParticipantSelect.appendChild(
        criarOpcao(
          `${nome} — ${km} km`,
          participante.id
        )
      );
    });
  }
}

// ==========================================
// 18. ATUALIZAR PÁGINA DE DESAFIOS
// ==========================================

async function carregarDesafios() {
  if (myChallengesSection) {
    myChallengesSection.hidden = true;
  }

  if (challengeAdminPanel) {
    challengeAdminPanel.hidden = !isAdmin;
  }

  await Promise.all([
    carregarMeuProgresso(),
    isAdmin
      ? carregarPainelAdmin()
      : Promise.resolve()
  ]);
}

// ==========================================
// 19. AUTORIZAR ATLETA NO DESAFIO
// ==========================================

document.getElementById('authorizeChallengeButton')
  ?.addEventListener('click', async event => {
    if (!isAdmin) return;

    const button = event.currentTarget;
    const athleteId = adminAthleteSelect?.value;

    if (!athleteId) {
      toast('Selecione um atleta primeiro.');
      return;
    }

    button.disabled = true;
    button.textContent = 'Autorizando...';

    const { error } = await supabase
      .from('challenge_participants')
      .insert({
        user_id: athleteId,
        challenge_key: CHALLENGE_KEY
      });

    button.disabled = false;
    button.textContent = 'LIBERAR THE LAST 100K';

    if (error) {
      console.error('Erro ao autorizar atleta:', error);

      if (error.code === '23505') {
        toast('Esse atleta já está autorizado.');
      } else {
        toast('Não foi possível autorizar o atleta.');
      }

      return;
    }

    if (challengeAdminMessage) {
      challengeAdminMessage.textContent =
        'Atleta autorizado com sucesso!';
    }

    toast('Atleta liberado no desafio!');

    await carregarDesafios();
  });

// ==========================================
// 20. REGISTRAR QUILÔMETROS DO ATLETA
// ==========================================

document.getElementById('registerKmButton')
  ?.addEventListener('click', async event => {
    if (!isAdmin) return;

    const button = event.currentTarget;

    const participantId = adminParticipantSelect?.value;
    const km = Number(adminKmInput?.value);

    const source = adminSourceSelect?.value || 'Outro';
    const note = adminKmNote?.value.trim() || null;

    if (!participantId) {
      toast('Selecione um participante.');
      return;
    }

    if (!Number.isFinite(km) || km <= 0) {
      toast('Informe uma distância válida.');
      return;
    }

    button.disabled = true;
    button.textContent = 'Registrando...';

    const { data, error } = await supabase.rpc(
      'admin_add_challenge_km',
      {
        p_participant_id: participantId,
        p_km_added: km,
        p_source: source,
        p_note: note
      }
    );

    button.disabled = false;
    button.textContent = 'REGISTRAR QUILÔMETROS';

    if (error) {
      console.error('Erro ao registrar quilômetros:', error);
      toast('Não foi possível registrar os quilômetros.');
      return;
    }

    if (adminKmInput) {
      adminKmInput.value = '';
    }

    if (adminKmNote) {
      adminKmNote.value = '';
    }

    if (challengeAdminMessage) {
      challengeAdminMessage.textContent =
        `Registro realizado! Total atualizado: ${formatarKm(data)} km.`;
    }

    toast('Quilômetros registrados com sucesso!');

    await carregarDesafios();
  });


// ==========================================
// 21. IYFY TRAINING — BIBLIOTECA E PLANILHAS
// ==========================================

const trainingLibrary = document.getElementById('trainingLibrary');
const trainingProgramView = document.getElementById('trainingProgramView');

const trainingPrograms = {
  '5k-start': {
    title: '5K', distance: '5K', level: 'INICIANTE', subtitle: 'Adaptação inicial',
    objective: 'Familiarizar o corredor com a corrida, desenvolver tolerância gradual ao esforço e estabelecer uma rotina.',
    prerequisite: 'Conseguir caminhar aproximadamente 30 minutos sem desconforto e não apresentar contraindicações conhecidas à prática.',
    intensity: 'PSE 2–3 — esforço leve, com respiração confortável e possibilidade de conversar normalmente.',
    sessions: [
      ['07/12','8 × (1 min correndo + 2 min caminhando)'],['09/12','8 × (1 min correndo + 2 min caminhando)'],['12/12','8 × (1 min correndo + 2 min caminhando)'],
      ['14/12','8 × (1 min 30 s correndo + 2 min caminhando)'],['16/12','8 × (1 min 30 s correndo + 2 min caminhando)'],['19/12','8 × (1 min 30 s correndo + 1 min 30 s caminhando)'],
      ['21/12','8 × (2 min correndo + 2 min caminhando)'],['23/12','8 × (2 min correndo + 1 min 30 s caminhando)'],['26/12','6 × (3 min correndo + 2 min caminhando)'],
      ['28/12','6 × (2 min correndo + 2 min caminhando)'],['30/12','6 × (2 min correndo + 2 min caminhando)']
    ],
    note: 'O objetivo não é correr rápido, mas completar os intervalos com conforto. Se a sessão ficar difícil, repita a etapa anterior ou aumente os períodos de caminhada.'
  },
  '5k-evolution': {
    title: '5K', distance: '5K', level: 'INTERMEDIÁRIO', subtitle: 'Desenvolvimento e manutenção',
    objective: 'Consolidar a capacidade de correr continuamente, melhorar a resistência aeróbica e manter a consistência.',
    prerequisite: 'Já conseguir correr 5 km continuamente.', intensity: 'PSE 2–3 — corrida leve, com respiração confortável e possibilidade de conversar normalmente.',
    sessions: [
      ['07/12','25 min de corrida leve'],['09/12','25 min de corrida leve'],['12/12','30 min de corrida leve'],['14/12','30 min de corrida leve'],['16/12','25 min de corrida leve'],['19/12','35 min de corrida leve'],['21/12','30 min de corrida leve'],['23/12','30 min de corrida leve'],['26/12','35 min de corrida leve'],['28/12','25 min de corrida leve'],['30/12','20–25 min de corrida leve']
    ],
    note: 'Quem já estiver habituado poderá terminar algumas sessões com quatro acelerações leves de 15 segundos, recuperando caminhando. É opcional e não deve ser feito por quem ainda não domina a corrida contínua ou apresenta fadiga.'
  },
  '10k-start': {
    title: '10K', distance: '10K', level: 'INICIANTE', subtitle: 'Construção de resistência',
    objective: 'Desenvolver gradualmente a resistência necessária para sustentar períodos maiores de corrida.',
    prerequisite: 'Completar aproximadamente 5 km, mesmo que em ritmo confortável, e já ter alguma experiência regular de corrida.',
    intensity: 'PSE 2–3 — esforço leve, com respiração confortável e possibilidade de conversar normalmente.',
    sessions: [
      ['07/12','6 × (3 min correndo + 2 min caminhando)'],['09/12','6 × (3 min correndo + 2 min caminhando)'],['12/12','7 × (3 min correndo + 2 min caminhando)'],['14/12','7 × (3 min correndo + 2 min caminhando)'],['16/12','6 × (4 min correndo + 2 min caminhando)'],['19/12','7 × (4 min correndo + 2 min caminhando)'],['21/12','6 × (4 min correndo + 2 min caminhando)'],['23/12','7 × (4 min correndo + 2 min caminhando)'],['26/12','8 × (4 min correndo + 2 min caminhando)'],['28/12','6 × (3 min correndo + 2 min caminhando)'],['30/12','6 × (3 min correndo + 2 min caminhando)']
    ],
    note: 'O propósito é aumentar gradualmente o tempo acumulado de corrida, sem obrigar o atleta a completar 10 km durante dezembro. Este programa não é indicado para uma pessoa sedentária começar do zero e completar 10 km em três semanas.'
  },
  '10k-evolution': {
    title: '10K', distance: '10K', level: 'INTERMEDIÁRIO', subtitle: 'Consolidação aeróbica',
    objective: 'Manter a regularidade, desenvolver a resistência aeróbica e preparar o corredor para uma temporada mais estruturada.',
    prerequisite: 'Conseguir completar 10 km confortavelmente e ter experiência recente de treinamento regular.',
    intensity: 'PSE 2–3 — corrida leve, com respiração confortável e possibilidade de conversar normalmente.',
    sessions: [
      ['07/12','35 min de corrida leve'],['09/12','30 min de corrida leve'],['12/12','40 min de corrida leve'],['14/12','40 min de corrida leve'],['16/12','35 min de corrida leve'],['19/12','45 min de corrida leve'],['21/12','40 min de corrida leve'],['23/12','35 min de corrida leve'],['26/12','50 min de corrida leve'],['28/12','35 min de corrida leve'],['30/12','30 min de corrida leve']
    ],
    note: 'Não precisamos introduzir intervalados intensos neste curto período. A intenção é chegar a janeiro com uma rotina consistente, não acumular fadiga.'
  }
};

function trainingEscape(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function abrirPlanilha(programId) {
  const program = trainingPrograms[programId];
  if (!program || !trainingLibrary || !trainingProgramView) return;

  const rows = program.sessions.map(([date, session]) => `
    <tr><td>${trainingEscape(date)}</td><td>${trainingEscape(session)}</td></tr>
  `).join('');

  trainingLibrary.hidden = true;
  trainingProgramView.hidden = false;
  trainingProgramView.innerHTML = `
    <button class="text-button training-back" type="button" data-training-back>VOLTAR À BIBLIOTECA</button>
    <div class="training-detail-hero">
      <div><span class="eyebrow">IYFY TRAINING · ${trainingEscape(program.level)}</span>
      <h2>${trainingEscape(program.title)}</h2><p>${trainingEscape(program.subtitle)}</p></div>
      <div class="training-detail-distance">${trainingEscape(program.distance)}</div>
    </div>
    <div class="training-detail-grid">
      <article class="training-detail-card"><span class="training-level">OBJETIVO</span><p>${trainingEscape(program.objective)}</p></article>
      <article class="training-detail-card"><span class="training-level">PRÉ-REQUISITO</span><p>${trainingEscape(program.prerequisite)}</p></article>
      <article class="training-detail-card"><span class="training-level">INTENSIDADE</span><p>${trainingEscape(program.intensity)}</p></article>
    </div>
    <section class="training-detail-section"><div class="eyebrow">07 A 30 DE DEZEMBRO</div><h3>Planilha de corrida</h3>
      <div class="training-table-wrap"><table class="training-table"><thead><tr><th>DATA</th><th>SESSÃO</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="training-note">${trainingEscape(program.note)}</p>
    </section>
    <section class="training-detail-section"><div class="eyebrow">COMPLEMENTO DOS QUATRO PROGRAMAS</div><h3>Fortalecimento muscular</h3>
      <div class="training-strength-grid">
        <div class="training-detail-card"><h4>Treinamento A — membros inferiores e estabilidade</h4><ul>
          <li>Agachamento até uma cadeira — 2 × 8–12</li><li>Elevação pélvica — 2 × 10–12</li><li>Elevação de panturrilhas — 2 × 12–15</li><li>Bird dog — 2 × 8 por lado</li></ul></div>
        <div class="training-detail-card"><h4>Treinamento B — força e controle corporal</h4><ul>
          <li>Subida em degrau baixo e estável — 2 × 8 por lado</li><li>Elevação pélvica unilateral assistida ou bilateral — 2 × 8–10</li><li>Prancha lateral com joelhos apoiados — 2 × 15–20 s por lado</li><li>Elevação de panturrilhas com joelhos levemente flexionados — 2 × 12</li></ul></div>
      </div>
      <p class="training-note">Descansar de 45 a 90 segundos entre as séries. Executar os movimentos com controle e sem chegar à falha muscular. Iniciantes podem começar com uma série por exercício. Interromper diante de dor ou perda de controle do movimento.</p>
    </section>
    <section class="training-detail-section"><div class="eyebrow">ROTINA SEMANAL</div><h3>Organização e recuperação</h3>
      <div class="training-week-grid"><span>SEGUNDA</span><b>Corrida</b><span>TERÇA</span><b>Fortalecimento A</b><span>QUARTA</span><b>Corrida</b><span>QUINTA</span><b>Recuperação</b><span>SEXTA</span><b>Fortalecimento B</b><span>SÁBADO</span><b>Corrida</b><span>DOMINGO</span><b>Descanso</b></div>
    </section>
    <section class="training-detail-section"><div class="eyebrow">ANTES E DEPOIS DA CORRIDA</div><h3>Aquecimento e desaquecimento</h3>
      <div class="training-detail-grid"><div class="training-detail-card"><h4>Antes · 5–8 minutos</h4><ul><li>Caminhada progressiva</li><li>Mobilidade de tornozelos e quadril</li><li>Movimentos dinâmicos leves</li></ul></div><div class="training-detail-card"><h4>Depois · 5 minutos</h4><ul><li>Caminhada leve</li><li>Recuperação da respiração</li><li>Hidratação</li></ul></div></div>
    </section>
    <section class="training-detail-section training-safety"><div class="eyebrow">ORIENTAÇÕES IMPORTANTES</div><h3>Regras de segurança IYFY TRAINING</h3>
      <ol><li>Não compensar treinos perdidos realizando sessões extras.</li><li>Não aumentar o ritmo para acompanhar outros corredores.</li><li>Não correr com dor persistente ou que altere a maneira de pisar.</li><li>Respeitar os dias de recuperação.</li><li>Em caso de tontura, dor no peito, falta de ar incomum ou mal-estar, interromper o exercício e procurar avaliação adequada.</li><li>Pessoas com doenças conhecidas, sintomas ou limitações relevantes devem buscar orientação profissional antes de iniciar.</li><li>Priorizar hidratação, roupas adequadas e horários menos quentes.</li><li>Esta planilha não substitui avaliação individual.</li></ol>
    </section>
    <p class="training-disclaimer">Edição de transição 2026 · 07 a 31 de dezembro. O conteúdo é educativo e geral. Ajuste ou interrompa a atividade se houver desconforto e procure orientação profissional quando necessário.</p>
    <button class="outline-button training-back-bottom" type="button" data-training-back>VOLTAR À BIBLIOTECA</button>
  `;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function voltarBibliotecaTreinos() {
  if (!trainingLibrary || !trainingProgramView) return;
  trainingProgramView.hidden = true;
  trainingProgramView.replaceChildren();
  trainingLibrary.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.getElementById('page-training')?.addEventListener('click', event => {
  const programButton = event.target.closest('[data-training-program]');
  if (programButton) abrirPlanilha(programButton.dataset.trainingProgram);
  if (event.target.closest('[data-training-back]')) voltarBibliotecaTreinos();
});



// ==========================================
// IYFY CHALLENGES — EXPLICAÇÃO DOS DESAFIOS 2027
// ==========================================

const challengeDescriptions = {
  'no-zero-days': {
    title: 'NO ZERO DAYS', tagline: 'Show up every day.',
    paragraphs: ['Durante todo o mês de janeiro, seu desafio será não ficar nenhum dia parado! Você deverá realizar alguma atividade física todos os dias. Vale correr, caminhar, andar de bicicleta, treinar na esteira, fazer flexões, polichinelos, lutar ou praticar qualquer outra atividade física.', 'O objetivo é simples: movimentar o corpo todos os dias, sem deixar nenhum dia zerado!']
  },
  'the-first-100k': {
    title: 'THE FIRST 100K', tagline: '100K. A new beginning.',
    paragraphs: ['Seu objetivo é acumular 100 quilômetros ou mais durante todo o mês de janeiro. Você pode dividir essa distância como quiser, correndo um pouco a cada dia ou fazendo distâncias maiores em determinados dias.', 'Vale corrida, caminhada e esteira. O importante é alcançar os 100 km até o final do mês!']
  },
  '28-days-running': {
    title: '28 DAYS RUNNING', tagline: '28 Days. Keep Moving.',
    paragraphs: ['O desafio é correr durante 28 dias consecutivos, sem pular nenhum dia! Você escolhe a distância: pode ser 1 km, 2 km, 3,5 km, 5 km, 10 km ou até mais.', 'Não importa a velocidade nem a distância percorrida. O importante é correr todos os dias durante os 28 dias do desafio.']
  },
  'last-runner-standing-level-1': {
    title: 'LAST RUNNER STANDING LEVEL 1', tagline: 'Only one remains.',
    paragraphs: ['Os participantes deverão completar voltas em um circuito ou quarteirão, cujo percurso será definido pela organização.', 'Ao final de cada volta, os últimos colocados serão eliminados da disputa. A dinâmica continuará se repetindo até restarem apenas 10 corredores.', 'Esses 10 sobreviventes garantirão uma vaga na grande final: a Batalha dos Sobreviventes!']
  },
  'iyfy-block-by-block': {
    title: 'IYFY BLOCK BY BLOCK', tagline: 'Explore More. Run Further.',
    paragraphs: ['Prepare-se para explorar a cidade correndo! Neste desafio, os participantes deverão percorrer diferentes ruas e bairros, conhecendo novos lugares enquanto acumulam quilômetros.', 'A proposta é sair da rota de sempre, descobrir novos caminhos e explorar a cidade passo a passo, ou melhor, bloco por bloco!']
  },
  'squad-250k': {
    title: 'SQUAD 250K', tagline: 'One team. 250 kilometers.',
    paragraphs: ['Monte seu squad com até 4 pessoas: você e mais 3 integrantes.', 'Juntos, vocês deverão acumular 250 quilômetros ou mais durante o período do desafio. Cada integrante pode contribuir com a distância que conseguir percorrer.', 'Vale corrida, caminhada e esteira. O objetivo é unir forças para alcançar os 250 km como equipe!']
  },
  'the-distance-is-yours': {
    title: 'THE DISTANCE IS YOURS', tagline: 'Your pace. Your distance. Your challenge.',
    paragraphs: ['Neste desafio, você escolhe a sua própria meta de distância! Pode ser 5 km, 10 km, 21 km, 42 km ou qualquer outra distância que desejar.', 'O objetivo é completar a distância escolhida, respeitando seu próprio ritmo e seus limites. Aqui, o desafio é seu e a conquista também!']
  },
  'last-runner-standing-level-2': {
    title: 'LAST RUNNER STANDING LEVEL 2', tagline: 'Only one remains.',
    paragraphs: ['A segunda edição do Last Runner Standing chega com a mesma dinâmica: os participantes deverão completar voltas em um circuito, e os últimos colocados serão eliminados a cada rodada.', 'A disputa continuará até restarem apenas 10 corredores. Os 10 sobreviventes garantirão sua classificação para a grande final, onde enfrentarão os classificados da primeira edição na Batalha dos Sobreviventes!']
  },
  'squad-500k': {
    title: 'SQUAD 500K', tagline: 'One team. 500 kilometers.',
    paragraphs: ['Monte seu squad com até 5 pessoas: você e mais 4 integrantes.', 'Juntos, vocês deverão acumular 500 quilômetros ou mais durante o período do desafio. Cada integrante poderá contribuir com quantos quilômetros conseguir.', 'Vale corrida, caminhada e esteira. Aqui, o trabalho em equipe será fundamental para alcançar os 500 km!']
  },
  'odyssey': {
    title: 'ODYSSEY', tagline: 'Every clue. A new discovery.',
    paragraphs: ['Prepare-se para uma caça ao tesouro! Durante o desafio, você receberá pistas que deverá interpretar e desvendar para descobrir os próximos passos.', 'Cada pista levará a uma nova descoberta, até que você consiga encontrar o destino final e conquistar a recompensa.', 'Fique atento aos detalhes: cada pista pode ser a chave para chegar ao tesouro!']
  },
  'squad-vs-squad': {
    title: 'SQUAD VS SQUAD', tagline: 'Your squad. Your mission.',
    paragraphs: ['É hora de colocar um squad contra o outro! Neste desafio, as equipes se enfrentarão em uma corrida de revezamento.', 'Cada integrante deverá cumprir sua parte do percurso e passar o revezamento para o próximo companheiro de equipe. Vence o squad que completar todo o percurso primeiro!', 'Estratégia, velocidade e trabalho em equipe farão a diferença.']
  },
  'last-runner-standing': {
    title: 'LAST RUNNER STANDING', tagline: 'The final.',
    paragraphs: ['Chegou a grande final! Os 20 corredores classificados nas duas edições anteriores do Last Runner Standing se enfrentarão em uma batalha para definir o último sobrevivente.', 'Mas não será uma corrida comum: o percurso terá aproximadamente 10 km, divididos em cerca de 10 voltas no circuito.', 'A cada volta, os últimos colocados serão eliminados, até restar apenas um corredor.', 'Aqui, não basta ser rápido. Será preciso combinar velocidade, resistência e estratégia para sobreviver até o final e conquistar o título de Last Runner Standing!']
  },
  'no-limits': {
    title: 'NO LIMITS', tagline: 'One team. No limits.',
    paragraphs: ['Monte seu squad com até 4 pessoas: você e mais 3 integrantes.', 'O objetivo é acumular o maior número possível de quilômetros durante o período do desafio. Cada integrante poderá contribuir com a distância que conseguir percorrer.', 'Ao final, todos os squads serão comparados, e a equipe que acumular a maior quilometragem será a grande vencedora!', 'Aqui, não existe uma distância mínima para alcançar. O objetivo é ir além e superar os outros squads!']
  },
  'the-last-200k': {
    title: 'THE LAST 200K', tagline: 'Grand finale.',
    paragraphs: ['Para fechar o ano com chave de ouro, seu desafio será acumular 200 quilômetros ou mais durante todo o mês de dezembro.', 'Você pode dividir essa distância como quiser ao longo do mês. Vale corrida, caminhada e esteira.', 'O objetivo é completar os 200 km e terminar o ano mostrando que não existem limites para quem está disposto a continuar!']
  }
};

const challengeGrid = document.querySelector('#page-challenges .challenge-grid');
const challengeUpcomingHeading = document.getElementById('challengesUpcomingHeading');
const challengeDetailView = document.getElementById('challengeDetailView');
const challengeDetailTitle = document.getElementById('challengeDetailTitle');
const challengeDetailTagline = document.getElementById('challengeDetailTagline');
const challengeDetailDescription = document.getElementById('challengeDetailDescription');

function openChallengeDetails(key) {
  const challenge = challengeDescriptions[key];
  if (!challenge || !challengeGrid || !challengeDetailView) return;

  challengeDetailTitle.textContent = challenge.title;
  challengeDetailTagline.textContent = challenge.tagline;
  challengeDetailDescription.replaceChildren();

  challenge.paragraphs.forEach(paragraph => {
    const p = document.createElement('p');
    p.textContent = paragraph;
    challengeDetailDescription.appendChild(p);
  });

  challengeGrid.hidden = true;
  if (challengeUpcomingHeading) challengeUpcomingHeading.hidden = true;
  challengeDetailView.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeChallengeDetails() {
  if (!challengeGrid || !challengeDetailView) return;
  challengeDetailView.hidden = true;
  challengeGrid.hidden = false;
  if (challengeUpcomingHeading) challengeUpcomingHeading.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

if (challengeGrid) {
  challengeGrid.addEventListener('click', event => {
    const button = event.target.closest('[data-challenge-info]');
    if (button) openChallengeDetails(button.dataset.challengeInfo);
  });
}

if (challengeDetailView) {
  challengeDetailView.addEventListener('click', event => {
    if (event.target.closest('[data-challenge-back]')) closeChallengeDetails();
  });
}


// ==========================================
// 21. INICIALIZAÇÃO
// ==========================================

carregarPublicacoes();
carregarDesafios();
