import { PrismaCRUDManager } from "../lib/helpers/useCrud.js";
import { ContributionInterface } from "../lib/interface/contribution.interface.js";
import { prisma } from "../lib/prisma/system/prisma.js";
import {
  Prisma,
  Contribution,
  RewardActionType,
} from "../lib/prisma/system/generated/prisma/client.js";
import useSlugify from "../lib/helpers/useSlugify.js";

const ContributionManage = new PrismaCRUDManager<
  Contribution,
  "contribution_id",
  typeof prisma.contribution
>(prisma.contribution, "contribution_id");

export const GetAllContributions = async ({
  after,
  before,
  classification,
  method: classification_method,
  status,
  type,
  limit,
  filter: { orderBy, sortBy, search },
  sentiment,
  language,
  user_id,
}: ContributionInterface) => {
  let where = {
    ...(sentiment && {
      sentiment,
    }),
    ...(classification && {
      classification,
    }),
    ...(classification_method && {
      classification_method,
    }),
    ...(status && {
      status,
    }),
    ...(type && {
      type,
    }),
    ...(language && {
      language: { contains: language, mode: "insensitive" },
    }),
    ...(user_id && {
      user: {
        user_id,
      },
    }),
  } as Prisma.ContributionWhereInput;

  return ContributionManage.read({
    where,
    limit,
    ...(after && {
      cursor: after,
      direction: "forward",
    }),
    ...(before && {
      cursor: before,
      direction: "backward",
    }),
    select: {
      contribution_id: true,
      type: true,
      content: true,
      slug: true,
      classification: true,
      classification_method: true,
      status: true,
      is_deleted: true,
      image_url: true,
      source_url: true,
      language: true,
      review_reason: true,
      reviewed_by: true,
      reviewed_at: true,
      confidence_score: true,
      barangay: true,
      municipality: true,
      province: true,
      region: true,
      created_at: true,
      sentiment: true,
      user: true,
    },
    orderBy: {
      [orderBy]: sortBy,
    },
  });
};

export const GetContributionById = async (contribution_id: string) => {
  return ContributionManage.readById(contribution_id, "contribution_id", {
    select: {
      contribution_id: true,
      type: true,
      content: true,
      slug: true,
      classification: true,
      classification_method: true,
      status: true,
      is_deleted: true,
      image_url: true,
      source_url: true,
      review_reason: true,
      reviewed_by: true,
      reviewed_at: true,
      confidence_score: true,
      sentiment: true,
    },
  });
};

export const CreateContribution = async (data: any) => {
  return ContributionManage.create({
    content: data.content,
    slug: useSlugify(data.type),
    type: data.type,
    classification: data.classification,
    barangay: data.barangay || "",
    municipality: data.municipality || "",
    province: data.province || "",
    region: data.region || "",
    classification_method: data.classification_method,
    status: data.status,
    image_url: data.image_url,
    source_url: data.source_url,
    confidence_score: data.confidence_score,
    ...(data.attachment && {
      image_url: data.attachment,
    }),
    user: {
      connect: {
        user_id: data.user_id,
      },
    },
  });
};

export const UpdateContributeById = async (data: any) => {
  return await prisma.$transaction(
    async (tx) => {
      // 1. Get the contribution
      const contribution = await tx.contribution.findUnique({
        where: {
          contribution_id: data.contribution_id,
        },
      });

      if (!contribution) {
        throw new Error("Contribution not found.");
      }

      // 2. Update contribution
      const updatedContribution = await tx.contribution.update({
        where: {
          contribution_id: data.contribution_id,
        },
        data: {
          status: data.status,
          classification: data.classification,
          classification_method: "MANUAL",
          language: data.language,
          review_reason: data.review_reason,
          reviewed_at: data.review_at,
          sentiment: data.sentiment,
          reviewer: {
            connect: {
              user_id: data.user_id,
            },
          },
        },
      });

      // 3. Award points only when transitioning to APPROVED
      const isNewlyApproved =
        data.status === "APPROVED" && contribution.status !== "APPROVED";

      if (isNewlyApproved) {
        const actionType = data.classification as RewardActionType;

        const rewardRule = await tx.rewardPointRule.findUnique({
          where: {
            action_type: actionType,
          },
        });

        if (rewardRule?.is_active) {
          // Prevent duplicate reward transactions
          const existingReward = await tx.rewardTransaction.findUnique({
            where: {
              contribution_id_action_type: {
                contribution_id: contribution.contribution_id,
                action_type: actionType,
              },
            },
          });

          if (!existingReward) {
            // Record reward transaction
            await tx.rewardTransaction.create({
              data: {
                user_id: contribution.user_id,
                contribution_id: contribution.contribution_id,
                reward_point_rule_id: rewardRule.reward_point_rule_id,
                action_type: actionType,
                points: rewardRule.points,
              },
            });

            // Increment existing points
            const userReward = await tx.userReward.upsert({
              where: {
                user_id: contribution.user_id,
              },
              create: {
                user_id: contribution.user_id,
                total_points: rewardRule.points,
              },
              update: {
                total_points: {
                  increment: rewardRule.points,
                },
              },
            });

            // Determine current reward level
            const level = await tx.rewardLevel.findFirst({
              where: {
                is_active: true,
                min_points: {
                  lte: userReward.total_points,
                },
              },
              orderBy: {
                min_points: "desc",
              },
            });

            await tx.userReward.update({
              where: {
                user_id: contribution.user_id,
              },
              data: {
                current_level_id: level?.reward_level_id ?? null,
              },
            });
          }
        }
      }

      return updatedContribution;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
};

export const SoftDeleteContribution = async (contribution_id: string) => {
  return ContributionManage.delete("contribution_id", contribution_id);
};
