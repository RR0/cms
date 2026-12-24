import { SsgContext, SsgStep } from "ssg-api"
import { SourceRegistry } from "./SourceRegistry.js"
import { writeFile } from "@javarome/fileutil"

type DateField = { value: number }

/** The fields of an EDTF date which are saved. */
interface DateFields {
  year: DateField
  month?: DateField
  day?: DateField
  hour?: DateField
  minute?: DateField
}

/**
 * Saves the index file collected by the SourceCommand.
 */
export class SourceIndexStep implements SsgStep {

  constructor(protected fileName: string, protected sourceCommand: SourceRegistry) {
  }

  /**
   * Dates are saved as text ("2025-12-18 02:14"): the fields of a date object could not be read back as a date,
   * so that the source lost its date the next time its page was built.
   */
  static toJson(index: object): string {
    return JSON.stringify(index, (key, value) =>
      key === "time" && value?.year ? SourceIndexStep.dateToString(value) : value, 2) + "\n"
  }

  protected static dateToString(date: DateFields): string {
    const pad = (value: number, length = 2) => String(value).padStart(length, "0")
    const {year, month, day, hour, minute} = date
    let str = pad(year.value, 4)
    if (month) {
      str += "-" + pad(month.value)
      if (day) {
        str += "-" + pad(day.value)
        if (hour && minute) {
          str += ` ${pad(hour.value)}:${pad(minute.value)}`
        }
      }
    }
    return str
  }

  execute(context: SsgContext): Promise<any> {
    context.log("Saving sources index at", this.fileName)
    const index = this.sourceCommand.registry
    const indexJson = SourceIndexStep.toJson(index)
    return writeFile(this.fileName, indexJson, "utf-8")
  }
}
