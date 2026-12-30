import type { Metadata } from "next";
import { NextStep, NumberedList, PageHero, SectionHeader } from "@/components/blocks";
import { LeadButton } from "@/components/leads/LeadButton";
import { Reveal } from "@/components/Reveal";
import { ReviewsPanel } from "@/components/reviews/ReviewsPanel";
import { ReviewButton, ReviewsProvider } from "@/components/reviews/ReviewsProvider";
import { ArrowLink, Container, Eyebrow, Section } from "@/components/ui";
import { photos } from "@/lib/images";
import { leadPresets } from "@/lib/lead-presets";
import { reviewPrinciples } from "@/lib/testimonials";

export const metadata: Metadata = {
  title: "Testimonials: Owners and Guests",
  description:
    "Read what visitors say about Bilva Resorts, Gokarna, see the overall rating and write a review of your own.",
};

export default function TestimonialsPage() {
  return (
    <ReviewsProvider>
      <PageHero
        eyebrow="Testimonials"
        light="In their"
        bold="own words."
        image={photos.heroTestimonials}
        summary="What people say about Bilva Resorts, and a place to add your own review."
      >
        <LeadButton lead={leadPresets.visit} variant="solid-light">
          Visit the site
        </LeadButton>
        <ReviewButton variant="outline-light" />
      </PageHero>

      <Section id="reviews" tone="mist" labelledBy="reviews-title">
        <Container>
          <SectionHeader id="reviews-title" eyebrow="Reviews" light="Guest" bold="experiences." />
          <ReviewsPanel />
        </Container>
      </Section>

      <Section tone="ink" labelledBy="principles-title">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <SectionHeader
              id="principles-title"
              eyebrow="Our promise"
              light="Your words,"
              bold="not ours."
              onDark
              column
            >
              <p>We do not write reviews ourselves, or change what a reviewer said.</p>
            </SectionHeader>
            <NumberedList items={reviewPrinciples} onDark columns="sm:grid-cols-1" />
          </div>
        </Container>
      </Section>

      <Section tone="paper" labelledBy="judge-title">
        <Container>
          <div className="grid gap-12 md:grid-cols-2 md:gap-16">
            <Reveal from="left">
              <Eyebrow>See it yourself</Eyebrow>
              <h2 id="judge-title" className="mt-4 text-[1.75rem] uppercase leading-[1.02] tracking-display md:text-4xl">
                <span className="block font-light">Judge it</span>
                <span className="block font-bold">for yourself.</span>
              </h2>
              <p className="mt-6 max-w-md text-base leading-7 text-graphite">
                The best review is your own. Walk the site, see the villa and ask our team anything.
              </p>
              <ArrowLink href="/villas#rooms" className="mt-6">
                See inside the villa
              </ArrowLink>
            </Reveal>
            <Reveal from="right" delay={0.1}>
              <Eyebrow>Owners and guests</Eyebrow>
              <h2 className="mt-4 text-[1.75rem] uppercase leading-[1.02] tracking-display md:text-4xl">
                <span className="block font-light">Tell us</span>
                <span className="block font-bold">about your stay.</span>
              </h2>
              <p className="mt-6 max-w-md text-base leading-7 text-graphite">
                If you own a villa, have stayed with us or have visited the site, we would like to hear from you.
              </p>
              <div className="mt-7">
                <ReviewButton variant="outline-dark" arrow />
              </div>
            </Reveal>
          </div>
        </Container>
      </Section>

      <NextStep
        light="Come and see"
        bold="Bilva Resorts."
        text="Choose a date that suits you and our team will show you the site and the villa."
        image={{ src: photos.bandTestimonials.src }}
        primary={{ label: "Schedule a site visit", lead: leadPresets.visit }}
        secondary={{ label: "See the villas", href: "/villas" }}
      />
    </ReviewsProvider>
  );
}
