import { Request, Response } from 'express';
import { EventService } from '../services/event.service.js';
import {
  AddSeatsInput,
  CreateEventInput,
  EventIdParam,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator.js';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as CreateEventInput;
    const event = await this.eventService.createEvent(input);

    res.status(201).json({
      success: true,
      data: { event },
    });
  };

  listUpcoming = async (req: Request, res: Response): Promise<void> => {
    const query = req.validatedQuery as ListEventsQuery;
    const result = await this.eventService.listUpcomingEvents(query);

    res.status(200).json({
      success: true,
      data: result,
    });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const query = req.validatedQuery as SearchEventsQuery;
    const result = await this.eventService.searchEvents(query);

    res.status(200).json({
      success: true,
      data: result,
    });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validatedParams as EventIdParam;
    const event = await this.eventService.getEventById(id);

    res.status(200).json({
      success: true,
      data: { event },
    });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validatedParams as EventIdParam;
    const input = req.body as UpdateEventInput;
    const event = await this.eventService.updateEvent(id, input);

    res.status(200).json({
      success: true,
      data: { event },
    });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validatedParams as EventIdParam;
    await this.eventService.deleteEvent(id);

    res.status(200).json({
      success: true,
      data: { deletedId: id },
    });
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.validatedParams as EventIdParam;
    const { seats } = req.body as AddSeatsInput;
    const event = await this.eventService.addSeats(id, seats);

    res.status(200).json({
      success: true,
      data: { event },
    });
  };
}
