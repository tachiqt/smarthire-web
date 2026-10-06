'use client';

import { useCallback, useEffect, useState } from 'react';
import Autoplay from 'embla-carousel-autoplay';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { bannerDisplayAPI } from '@/lib/api/bannerDisplayAPI';
import { getUploadUrl } from '@/lib/media-url';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi
} from '@/components/ui/carousel';
import type { Banner } from '@/components/admin/banners/types';

function mergeBanners(...groups: Banner[][]) {
  const seen = new Set<string>();
  return groups
    .flat()
    .filter(banner => {
      if (!banner?._id || seen.has(banner._id)) return false;
      seen.add(banner._id);
      return true;
    })
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
}

function PromoSlideImage({
  src,
  alt
}: {
  src: string;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_#1e3a5f_0%,_#0f172a_45%,_#020617_100%)]" />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="absolute inset-0 h-full w-full object-cover"
      onError={() => setFailed(true)}
    />
  );
}

export function LandingBannerCarousel() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const [middleRes, topRes] = await Promise.all([
          bannerDisplayAPI.getActiveBanners('middle'),
          bannerDisplayAPI.getActiveBanners('top')
        ]);
        const middle = middleRes.success ? middleRes.data || [] : [];
        const top = topRes.success ? topRes.data || [] : [];
        setBanners(mergeBanners(middle, top));
      } catch {
        setBanners([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!api) return;

    const onSelect = () => setCurrent(api.selectedScrollSnap());
    onSelect();
    api.on('select', onSelect);
    return () => {
      api.off('select', onSelect);
    };
  }, [api]);

  useEffect(() => {
    const banner = banners[current];
    if (banner?._id) {
      bannerDisplayAPI.trackImpression(banner._id);
    }
  }, [current, banners]);

  const handleBannerClick = useCallback(async (banner: Banner) => {
    try {
      await bannerDisplayAPI.trackClick(banner._id);
      if (banner.linkUrl) {
        const url = banner.linkUrl;
        if (url.startsWith('/') && !url.startsWith('//')) {
          window.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    } catch (error) {
      console.error('Error handling banner click:', error);
    }
  }, []);

  if (loading) {
    return (
      <section
        className="relative min-h-[520px] overflow-hidden bg-slate-950 md:min-h-[600px]"
        aria-label="Promotions"
        aria-busy="true">
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950 to-transparent" />
        <div className="relative z-10 flex h-full min-h-[inherit] flex-col justify-end px-6 pb-14 pt-20 md:px-12 md:pb-16">
          <div className="max-w-xl space-y-4">
            <div className="h-3 w-28 rounded-full bg-white/10" />
            <div className="h-10 w-2/3 rounded-xl bg-white/10" />
            <div className="h-4 w-full rounded-lg bg-white/10" />
            <div className="h-11 w-36 rounded-full bg-white/10" />
          </div>
        </div>
      </section>
    );
  }

  if (banners.length === 0) {
    return null;
  }

  const hasMultiple = banners.length > 1;

  return (
    <section className="relative overflow-hidden bg-slate-950" aria-label="Promotions">
      <Carousel
        setApi={setApi}
        opts={{ loop: hasMultiple, align: 'start' }}
        plugins={
          hasMultiple
            ? [
                Autoplay({
                  delay: 8000,
                  stopOnInteraction: true,
                  stopOnMouseEnter: true
                })
              ]
            : []
        }
        className="w-full">
        <CarouselContent className="-ml-0">
          {banners.map((banner, index) => (
            <CarouselItem key={banner._id} className="pl-0">
              <div className="relative min-h-[520px] md:min-h-[600px] lg:min-h-[660px]">
                <PromoSlideImage
                  src={getUploadUrl(banner.imageUrl)}
                  alt={banner.title}
                />

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/10" />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/25 to-transparent md:max-w-[70%]" />

                <div className="relative z-10 flex h-full min-h-[inherit] flex-col justify-end px-6 pb-28 pt-24 md:px-12 md:pb-32 lg:px-16">
                  <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-white/90 backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                      Featured promotion
                    </div>

                    <h2 className="text-3xl font-semibold leading-[1.15] tracking-tight text-white sm:text-4xl md:text-5xl lg:text-[3.25rem]">
                      {banner.title}
                    </h2>

                    {banner.description ? (
                      <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 md:text-lg">
                        {banner.description}
                      </p>
                    ) : null}

                    {banner.linkUrl ? (
                      <button
                        type="button"
                        onClick={() => handleBannerClick(banner)}
                        className="group mt-8 inline-flex items-center gap-2.5 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-black/20 transition hover:bg-white/90">
                        Learn more
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {hasMultiple ? (
                  <div className="pointer-events-none absolute right-6 top-8 z-10 hidden text-sm font-medium text-white/40 md:block">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                ) : null}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {hasMultiple ? (
          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-slate-950/80 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 md:px-12">
              <div className="flex items-center gap-2">
                {banners.map((banner, index) => (
                  <button
                    key={banner._id}
                    type="button"
                    aria-label={`Go to promotion ${index + 1}`}
                    onClick={() => api?.scrollTo(index)}
                    className={`rounded-full transition-all ${
                      index === current
                        ? 'h-2 w-10 bg-white'
                        : 'h-2 w-2 bg-white/35 hover:bg-white/55'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-medium tabular-nums text-white/50">
                  {current + 1} / {banners.length}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label="Previous promotion"
                    onClick={() => api?.scrollPrev()}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next promotion"
                    onClick={() => api?.scrollNext()}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20">
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Carousel>
    </section>
  );
}
