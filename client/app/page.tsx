"use client";

import { PrimaryFont, SecondaryFont } from "@/lib/typography";
import styles from "./page.module.scss";
import Image from "next/image";

//lib and hooks
import Header from "@/lib/ui/header";
import TitleWrapper from "@/lib/ui/titleWrapper";
import Footer from "@/lib/ui/footer";
import useFormQuery from "@/lib/hooks/useQuery";
import EducationResourceCard from "@/lib/ui/cards/education-reosurce-card";
import { OrganizationResult } from "@/lib/interface/organization/organization.interface";
import { EducationalResourceResult } from "@/lib/interface/education-resource/educational-resources.interface";
import SurveillanceMapClient from "@/lib/ui/home/map-client";
import { Personnel } from "@/lib/utils/personel";

//components
import Title from "@/components/Typography/Title/title";
import Avatar from "@/components/Avatar/avatar";
import Grid from "@/components/Grid/grid";
import Text from "@/components/Typography/Text/text";
import Paragraph from "@/components/Typography/Paragraph/paragraph";
import SkeletonCard from "@/lib/ui/loading/SkeletonCard";
import Button from "@/components/Button/button";

export default function Home() {
  const { data: OrganizationData } = useFormQuery<OrganizationResult>({
    key: ["Organizations"],
    url: "maintenance/organization",
    params: {
      orderBy: "created_at",
      sortBy: "asc",
    },
  });

  const { data: EducationalResourceData, isLoading: EducationLoading } =
    useFormQuery<EducationalResourceResult>({
      key: ["EducationalResources"],
      url: "maintenance/educational-resource",
      params: {
        status: "PUBLISHED",
      },
    });

  return (
    <div className={styles.container}>
      <Header />
      <section>
        <div className={styles.pageTitle}>
          <h2>
            Transforming Digital Conversations into{" "}
            <span
              style={{
                color: "#FFB633",
              }}
            >
              HIV INTELLIGENCE
            </span>
          </h2>
          <h2>Through Geospatial AI for Public Health Surveillance</h2>
        </div>
        <p className={SecondaryFont.className} style={{ textAlign: "justify" }}>
          AI-powered geospatial public health surveillance for monitoring HIV
          discourse, misinformation, stigma, and regional trends across the
          Philippines.
        </p>
        <div className={styles.buttons}>
          <Button type="button" size="md" variant="primary">
            Explore the Methodology
          </Button>
          <Button type="button" size="md" variant="primary">
            View Research Data
          </Button>
        </div>
      </section>
      <section id="#surveillance-map" className={styles.mapSection}>
        <TitleWrapper title="Surveillance Map" />
        <SurveillanceMapClient />
        <div className={styles.mapDisclaimer}>
          <Text size="sm" style={{ fontStyle: "italic", color: "#808080" }}>
            Disclaimer: This feature is intended for viewing the hotspot only.
            It is provided for display and monitoring purposes and does not
            allow any configuration changes or modifications to the hotspot
            settings.
          </Text>
        </div>
      </section>
      <section id="#educational-resources">
        <TitleWrapper title="Educational Resources" />
        <Grid gap={10} max={"1fr"} min={430}>
          {EducationLoading
            ? Array.from({ length: 6 }).map((node, index) => (
                <SkeletonCard key={index} />
              ))
            : EducationalResourceData?.data.edges.map(
                (
                  {
                    node: {
                      external_link,
                      thumbnail,
                      slug,
                      type,
                      summary,
                      title,
                    },
                  },
                  index,
                ) => (
                  <EducationResourceCard
                    key={index}
                    summary={summary}
                    thumbnail={thumbnail}
                    slug={slug}
                    type={type}
                    title={title}
                    route={
                      type === "EXTERNAL_LINK"
                        ? external_link
                        : `/educational-resources/${slug}`
                    }
                  />
                ),
              )}
        </Grid>
      </section>
      <section id="methodology">
        <TitleWrapper title="METHODOLOGY" />

        <Title size="md">A Four-Stage of Intelligence Pipeline</Title>
        <Paragraph
          className={SecondaryFont.className}
          style={{ textAlign: "justify" }}
        >
          From raw digital signal to targeted field deployment — each stage is
          designed for rigor, reproducibility, and ethical compliance.
        </Paragraph>
        <div className={styles.gridContainer}>
          {[
            {
              name: "Digital Signal Collection",
              description:
                "Publicly available HIV-related discussions are ethically collected from social media platforms, forums, and search trends. The system anonymizes personally identifiable information during data collection and gathers multilingual conversations to capture patterns in HIV awareness, stigma, misinformation, testing behavior, and treatment access across the Philippines.",
            },
            {
              name: "NLP Classification",
              description:
                "Collected conversations are analyzed using a fine-tuned multilingual BERT model to classify sentiment, HIV relevance, stigma, misinformation, help-seeking intent, and potential risk. Supporting multiple Philippine languages, the model transforms unstructured online discussions into meaningful public health insights.",
            },
            {
              name: "Geospatial Intelligence",
              description:
                "Classified conversations are geocoded and integrated with PostGIS to generate interactive maps and heatmaps that visualize regional trends, conversation density, stigma, misinformation, and HIV-related risk. These spatial insights help identify emerging hotspots and support location-based decision-making.",
            },
            {
              name: "Public Health Surveillance",
              description:
                "The analyzed data is presented through real-time dashboards and intelligence reports, enabling health agencies, local government units, researchers, and advocacy organizations to monitor trends, prioritize interventions, combat misinformation, and strengthen evidence-based HIV prevention strategies.",
            },
          ].map((item, index) => (
            <div key={index} className={styles.methodologyItem}>
              <div>
                <div className={styles.stage}>
                  <span className={PrimaryFont.className}>
                    Stage 0{index + 1}
                  </span>
                </div>
                {/* <br/> */}
                <Title className={PrimaryFont.className} size="sm">
                  {item.name}
                </Title>
              </div>
              <Paragraph
                className={SecondaryFont.className}
                style={{ textAlign: "justify" }}
              >
                {item.description}
              </Paragraph>
            </div>
          ))}
        </div>
      </section>

      <section id="#research-paper">
        <TitleWrapper title="Research Partners" />
        <Grid gap={50} max={200} min={100}>
          {OrganizationData?.data.edges.map(
            ({ node: { logo, name } }, index) => (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 10,
                }}
                key={index}
              >
                <Avatar src={logo} variant="xxxl" />
                <Text
                  style={{ textAlign: "center", fontWeight: "bolder" }}
                  size="md"
                >
                  {name}
                </Text>
              </div>
            ),
          )}
        </Grid>
      </section>

      <section>
        <TitleWrapper title="Funding and Institutional Support" />

        <Grid gap={50}>
          <div className={styles.organization}>
            <Image
              src="/assets/dost_pchrd.png"
              alt="Philippine Council for Health Research and Development seal"
              height={145}
              width={150}
              style={{ objectFit: "contain" }}
            />

            <Title size="md">
              Philippine Council for Health Research and Development
            </Title>
            <Paragraph>
              DOST agency supporting health research and development.
            </Paragraph>
          </div>

          <div className={styles.organization}>
            <Image
              src="/assets/dost_seal.webp"
              alt="Department of Science and Technology seal"
              height={125}
              width={150}
              style={{ objectFit: "contain" }}
            />

            <Title size="md">Department of Science and Technology</Title>
            <Paragraph>
              Advancing science, technology, and innovation in the Philippines.
            </Paragraph>
          </div>
        </Grid>
      </section>

      <section>
        <TitleWrapper title="The Team" />
        <div className={styles.teamHeader}>
          <Title size="lg" style={{ color: "#35408E" }}>
            Research & Advocates
          </Title>
          <Paragraph
            className={SecondaryFont.className}
            style={{ marginBottom: 10, textAlign: "justify" }}
          >
            Advocaid is built by a multidisciplinary team of student
            researchers, faculty advisers, and government health partners —
            united by the shared goal of ending the Philippine HIV epidemic
            through better intelligence.
          </Paragraph>
        </div>

        <Grid max={"1fr"} min={300} gap={20}>
          {Personnel.map(({ name, info }) =>
            info.map(({ name, position, url }, index) => (
              <div className={styles.team_card} key={index}>
                <div className={styles.avatar}>
                  <Image
                    src={url ?? ""}
                    alt={name}
                    layout="fill"
                    objectFit="cover"
                    objectPosition="top"
                  />
                </div>
                <div className={styles.divider}></div>
                <div className={styles.sub_team_card}>
                  <h1 style={{ fontWeight: 900 }}>{name}</h1>
                  <Text size="sm">{position}</Text>
                </div>
              </div>
            )),
          )}
        </Grid>
      </section>
      <br />
      <br />
      <br />
      <Footer />
    </div>
  );
}
