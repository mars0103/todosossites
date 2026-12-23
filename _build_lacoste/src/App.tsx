import ClothingRailHero from "@/components/ui/product-rail-gallery";
import type { RailGarment } from "@/components/ui/product-rail-gallery";

const cores: { id: string; nome: string; cor: string; texto: string }[] = [
  { id: "verde", nome: "Verde", cor: "#0b6b45", texto: "O verde da casa. Petit piqué de algodão, gola de ribana e o crocodilo bordado no peito." },
  { id: "branco", nome: "Branco", cor: "#f2f0ea", texto: "A polo branca de quadra, a que começou tudo. Combina com qualquer coisa do armário." },
  { id: "marinho", nome: "Marinho", cor: "#15233f", texto: "Azul marinho profundo, o coringa que serve do clube ao escritório." },
  { id: "azul", nome: "Azul", cor: "#2a6fb8", texto: "Azul vivo de céu aberto, com o mesmo caimento clássico." },
  { id: "vermelho", nome: "Vermelho", cor: "#c2182c", texto: "Vermelho forte para quem quer ser visto antes de falar." },
  { id: "rosa", nome: "Rosa", cor: "#eea3b6", texto: "Rosa suave, leve, de tarde de domingo." },
  { id: "amarelo", nome: "Amarelo", cor: "#f0bf2e", texto: "Amarelo quente que faz o verde do crocodilo aparecer ainda mais." },
  { id: "preto", nome: "Preto", cor: "#17181b", texto: "Preto liso, sem enfeite, só a malha e o bordado." },
  { id: "cinza", nome: "Cinza mescla", cor: "#a4a9ae", texto: "Cinza claro de dia a dia, discreto e fácil de usar." },
  { id: "bordo", nome: "Bordô", cor: "#6a1c2d", texto: "Bordô fechado, elegante em qualquer estação." },
];

const itens: RailGarment[] = cores.map((c) => ({
  id: c.id,
  name: `Polo L.12.12 ${c.nome}`,
  description: c.texto,
  color: c.cor,
  tag: "L.12.12",
  details: ["Petit piqué de algodão", "Corte clássico", "Crocodilo bordado", "Dois botões de madrepérola"],
  image: `./polos/${c.id}-front.png`,
  backImage: `./polos/${c.id}-back.png`,
  sideImage: `./polos/${c.id}-side.png`,
}));

const numeros = [
  { n: "L", t: "de Lacoste, o nome da casa." },
  { n: "1", t: "o tecido: petit piqué de algodão." },
  { n: "2", t: "manga curta." },
  { n: "12", t: "amostras até a polo ser aprovada." },
];

export default function App() {
  return (
    <div className="relative">
      <div aria-hidden="true" className="fundo pointer-events-none fixed inset-0 -z-20" />
      <div aria-hidden="true" className="croc-marca pointer-events-none fixed -right-[12vw] top-[6vh] -z-10 h-[88vh] w-[88vh] rotate-[-8deg]" />
      

      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between px-6 py-5">
        <a href="#colecao" aria-label="Lacoste" className="rounded-full bg-[#f4f2ec] px-5 py-2 shadow-lg shadow-black/25">
          <img src="./logo.svg" alt="Lacoste" className="h-7 w-auto" />
        </a>
        <nav className="flex gap-6 text-[13px] text-foreground/85">
          <a className="hover:text-foreground" href="#colecao">arara</a>
          <a className="hover:text-foreground" href="#l1212">l.12.12</a>
          <a className="hover:text-foreground" href="#fim">sobre o conceito</a>
        </nav>
      </header>

      <section id="colecao" className="relative flex min-h-svh items-center justify-center pt-16">
        <ClothingRailHero
          items={itens}
          hanger="wood"
          autoplay
          interval={2800}
          eyebrow="Polo L.12.12, dez cores na arara"
          heading="Passe a mão na arara e veja a polo por todos os lados."
          caption="Passe o mouse pela arara, arraste um cabide, clique para ver de perto."
          labels={{ front: "Frente", back: "Costas", close: "Fechar", show: "Mostrar" }}
          action={
            <a href="#l1212" className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-card-foreground shadow-md outline-none transition-transform hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-ring">
              Por que L.12.12?
            </a>
          }
        />
        <p className="absolute bottom-6 left-6 max-w-[30ch] text-[11px] leading-relaxed text-muted-foreground">Petit piqué de algodão, corte clássico e o crocodilo bordado no peito.</p>
        <p className="absolute bottom-6 right-6 text-[11px] text-muted-foreground">Clique numa polo para virar e ver as costas.</p>
      </section>

      <section id="l1212" className="relative mx-auto flex min-h-svh max-w-5xl flex-col justify-center gap-12 px-6 py-24">
        <div className="max-w-2xl">
          <p className="mb-3 text-[11px] tracking-[0.2em] text-muted-foreground">Por dentro do nome</p>
          <h2 className="text-balance text-4xl font-medium tracking-tight sm:text-5xl">L.12.12 não é um código qualquer.</h2>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Cada parte do nome conta um pedaço da história da polo original da Lacoste: a marca, o tecido, a manga e o rigor de quem só aprovou depois de refazer.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          {numeros.map((n) => (
            <div key={n.n} className="rounded-2xl border border-border bg-white/5 p-6 backdrop-blur-sm">
              <p className="text-6xl font-semibold tracking-tight text-foreground">{n.n}</p>
              <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">{n.t}</p>
            </div>
          ))}
        </div>
      </section>

      <footer id="fim" className="relative px-6 pb-20 pt-10 text-center">
        <p className="text-[12px] text-muted-foreground">Polos geradas por IA para este conceito e logo oficial da marca aplicada por cima. Nada aqui é loja ou material oficial.</p>
      </footer>

      <p className="pointer-events-none fixed inset-x-0 bottom-3 z-30 text-center text-[11px] text-foreground/70">Conceito de design, sem vínculo oficial com a Lacoste.</p>
    </div>
  );
}
