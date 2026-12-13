import type { NextFunction, Request, RequestHandler, Response } from 'express';

type Controller = (req: Request, res: Response, next: NextFunction) => Promise<void> | void;

export default function ctrlWrapper(controller: Controller): RequestHandler {
  return async (req, res, next) => {
    try {
      await controller(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}
