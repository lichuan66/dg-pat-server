import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as userService from '../services/userService';

export async function list(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const keyword = req.query.keyword as string;
    const status = req.query.status ? parseInt(req.query.status as string) : undefined;
    const role = req.query.role as string;

    const result = await userService.getUserList({ page, pageSize, keyword, status, role });
    res.json({ data: result, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function detail(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.getUserById(parseInt(req.params.id));
    if (!user) {
      res.status(404).json({ message: '用户不存在' });
      return;
    }
    res.json({ data: user, message: 'ok' });
  } catch (error) {
    next(error);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({ data: user, message: '创建成功' });
  } catch (error) {
    next(error);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.updateUser(parseInt(req.params.id), req.body);
    res.json({ data: user, message: '更新成功' });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await userService.deleteUser(parseInt(req.params.id));
    res.json({ message: '删除成功' });
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await userService.updateUserStatus(parseInt(req.params.id), req.body.status);
    res.json({ message: '状态更新成功' });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { oldPassword, newPassword } = req.body;
    await userService.changePassword(req.user!.id, oldPassword, newPassword);
    res.json({ message: '密码修改成功' });
  } catch (error) {
    next(error);
  }
}
