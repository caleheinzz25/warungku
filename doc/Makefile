# Makefile untuk kompilasi dokumentasi LaTeX Warungku
# Jalankan dari dalam folder doc/:
#   make        -> kompilasi main.tex menjadi main.pdf
#   make clean  -> hapus file bantu kompilasi (.aux, .log, .toc, dll.)
#   make distclean -> hapus file bantu dan main.pdf
#   make watch  -> kompilasi otomatis saat ada perubahan (butuh latexmk)
#   make help   -> tampilkan daftar target

TEX_ENGINE := pdflatex
LATEXMK    := latexmk
MAIN       := main
TARGET_PDF := $(MAIN).pdf
CHAPTERS   := $(wildcard chapters/*.tex)
TEX_FLAGS  := -interaction=nonstopmode -halt-on-error

AUX_FILES  := $(MAIN).aux $(MAIN).log $(MAIN).out $(MAIN).toc \
              $(MAIN).lof $(MAIN).lot $(MAIN).fls $(MAIN).fdb_latexmk \
              $(MAIN).synctex.gz chapters/*.aux

.PHONY: all pdf check clean distclean watch help

all: $(TARGET_PDF)

pdf: $(TARGET_PDF)

$(TARGET_PDF): $(MAIN).tex $(CHAPTERS) | check
	@if command -v $(LATEXMK) >/dev/null 2>&1; then \
		$(LATEXMK) -pdf $(TEX_FLAGS) $(MAIN).tex; \
	else \
		$(TEX_ENGINE) $(TEX_FLAGS) $(MAIN).tex && \
		$(TEX_ENGINE) $(TEX_FLAGS) $(MAIN).tex; \
	fi
	@echo "Berhasil membuat $(TARGET_PDF)"

check:
	@if ! command -v $(TEX_ENGINE) >/dev/null 2>&1 && ! command -v $(LATEXMK) >/dev/null 2>&1; then \
		echo "Error: $(TEX_ENGINE) atau $(LATEXMK) tidak ditemukan."; \
		echo "Instal TeX Live terlebih dahulu:"; \
		echo "  Ubuntu/Debian: sudo apt install -y texlive-latex-base texlive-latex-extra texlive-lang-other texlive-fonts-recommended"; \
		echo "  Arch Linux:    sudo pacman -S texlive-basic texlive-latexrecommended texlive-latexextra texlive-langother"; \
		exit 1; \
	fi

watch: check
	@if command -v $(LATEXMK) >/dev/null 2>&1; then \
		$(LATEXMK) -pdf -pvc $(TEX_FLAGS) $(MAIN).tex; \
	else \
		echo "Error: target 'watch' membutuhkan 'latexmk'."; \
		exit 1; \
	fi

clean:
	rm -f $(AUX_FILES)

distclean: clean
	rm -f $(TARGET_PDF)

help:
	@echo "Target yang tersedia:"
	@echo "  make / make pdf   - Kompilasi $(MAIN).tex menjadi $(TARGET_PDF)"
	@echo "  make watch        - Pantau perubahan dan kompilasi ulang otomatis (butuh latexmk)"
	@echo "  make clean        - Hapus file sementara LaTeX (.aux, .log, .toc, dll.)"
	@echo "  make distclean    - Hapus file sementara dan $(TARGET_PDF)"
	@echo "  make check        - Cek ketersediaan pdflatex / latexmk"
